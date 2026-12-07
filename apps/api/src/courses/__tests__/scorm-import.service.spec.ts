import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { deflateRawSync } from 'zlib';
import { Readable } from 'stream';
import { CoursesService } from '../courses.service';
import { ScormImportService } from '../scorm-import.service';
import { StorageService } from '../../storage/storage.service';
import { UserRole } from '@compliance/shared';
import type { CreateCourseDto } from '../dto/create-course.dto';
import type { JwtPayload } from '@compliance/shared';

const requester: JwtPayload = {
  sub: 'master-id',
  email: 'master@example.com',
  role: UserRole.MASTER_ADMIN,
  storeId: null,
};

const courseDto: CreateCourseDto = {
  title: 'Imported course',
  shortDescription: 'Short course description',
  description: 'Full course description for testing',
  estimatedDurationMinutes: 45,
};

const coursesService = {
  createCourseFromScorm: jest.fn().mockResolvedValue({ id: 'course-id' }),
  addScormPackageToCourse: jest.fn(),
  validateScormImportTarget: jest.fn(),
};

const storageService = {
  uploadPackageAsset: jest.fn(),
  deleteKey: jest.fn(),
};

function createFile(contents: Buffer): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname: 'course.zip',
    encoding: '7bit',
    mimetype: 'application/zip',
    size: contents.length,
    stream: Readable.from(contents),
    destination: '',
    filename: '',
    path: '',
    buffer: contents,
  };
}

function createManifest(schemaVersion = '1.2', href = 'sco/launch.html'): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<manifest xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
  identifier="sample" version="1.2">
  <metadata><schema>ADL SCORM</schema><schemaversion>${schemaVersion}</schemaversion></metadata>
  <organizations default="org">
    <organization identifier="org">
      <title>Manifest course</title>
      <item identifier="item-1" identifierref="resource-1">
        <title>First activity</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="resource-1" type="webcontent" adlcp:scormtype="sco" href="${href}" />
  </resources>
</manifest>`;
}

function createZip(files: Array<{ name: string; contents: string }>): Buffer {
  const localRecords: Buffer[] = [];
  const centralRecords: Buffer[] = [];
  let localOffset = 0;

  for (const file of files) {
    const name = Buffer.from(file.name);
    const contents = Buffer.from(file.contents);
    const compressed = deflateRawSync(contents);
    const crc = crc32(contents);
    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(contents.length, 22);
    local.writeUInt16LE(name.length, 26);
    name.copy(local, 30);
    localRecords.push(local, compressed);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(contents.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(localOffset, 42);
    name.copy(central, 46);
    centralRecords.push(central);
    localOffset += local.length + compressed.length;
  }

  const centralDirectory = Buffer.concat(centralRecords);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12);
  end.writeUInt32LE(localOffset, 16);
  return Buffer.concat([...localRecords, centralDirectory, end]);
}

function crc32(contents: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of contents) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ ((crc & 1) === 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

describe('ScormImportService', () => {
  let service: ScormImportService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ScormImportService,
        { provide: CoursesService, useValue: coursesService },
        { provide: StorageService, useValue: storageService },
      ],
    }).compile();
    service = moduleRef.get(ScormImportService);
  });

  it('creates a course from valid SCORM 1.2 manifest and uploads package files', async () => {
    const file = createFile(
      createZip([
        { name: 'imsmanifest.xml', contents: createManifest() },
        { name: 'sco/launch.html', contents: '<html>SCORM content</html>' },
      ]),
    );

    await expect(service.importAsCourse(courseDto, file, requester)).resolves.toEqual({
      id: 'course-id',
    });

    expect(coursesService.createCourseFromScorm).toHaveBeenCalledWith(
      courseDto,
      expect.objectContaining({
        manifestTitle: 'Manifest course',
        activities: [
          {
            identifier: 'item-1',
            title: 'First activity',
            launchPath: 'sco/launch.html',
          },
        ],
      }),
      requester,
    );
    expect(storageService.uploadPackageAsset).toHaveBeenCalledTimes(2);
  });

  it('rejects SCORM 2004 manifests before storing any package files', async () => {
    const file = createFile(
      createZip([
        { name: 'imsmanifest.xml', contents: createManifest('2004 4th Edition') },
        { name: 'sco/launch.html', contents: '<html>SCORM content</html>' },
      ]),
    );

    await expect(service.importAsCourse(courseDto, file, requester)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(storageService.uploadPackageAsset).not.toHaveBeenCalled();
  });

  it('rejects launch paths that escape the package root', async () => {
    const file = createFile(
      createZip([
        { name: 'imsmanifest.xml', contents: createManifest('1.2', '../launch.html') },
        { name: 'launch.html', contents: '<html>SCORM content</html>' },
      ]),
    );

    await expect(service.importAsCourse(courseDto, file, requester)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(storageService.uploadPackageAsset).not.toHaveBeenCalled();
  });
});
