import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { basename, extname } from 'path';
import { XMLParser } from 'fast-xml-parser';
import * as yauzl from 'yauzl';
import type { CreateCourseDto } from './dto/create-course.dto';
import { CoursesService } from './courses.service';
import { StorageService } from '../storage/storage.service';
import type { JwtPayload } from '@compliance/shared';

const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 250 * 1024 * 1024;
const MAX_ENTRY_BYTES = 100 * 1024 * 1024;
const MAX_ENTRIES = 3_000;

interface PackageFile {
  path: string;
  contents: Buffer;
  mimetype: string;
}

interface ScormActivity {
  identifier: string;
  title: string;
  launchPath: string;
}

interface ParsedPackage {
  title: string;
  activities: ScormActivity[];
  files: PackageFile[];
}

interface PackageImportResult {
  courseId: string;
  moduleTitle: string;
  lessonCount: number;
}

type XmlRecord = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  processEntities: false,
});

const MIME_TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.gif': 'image/gif',
  '.html': 'text/html',
  '.htm': 'text/html',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.swf': 'application/x-shockwave-flash',
  '.txt': 'text/plain',
  '.wav': 'audio/wav',
  '.webm': 'video/webm',
  '.xml': 'application/xml',
};

@Injectable()
export class ScormImportService {
  private readonly logger = new Logger(ScormImportService.name);

  constructor(
    private readonly coursesService: CoursesService,
    private readonly storageService: StorageService,
  ) {}

  async importAsCourse(
    dto: CreateCourseDto,
    file: Express.Multer.File,
    requester: JwtPayload,
  ): Promise<{ id: string }> {
    const parsed = await this.parsePackage(file.buffer, file.originalname);
    const packageId = randomUUID();
    const storageKey = `scorm/${packageId}`;
    const uploadedKeys = await this.storeFiles(storageKey, parsed.files);

    try {
      const course = await this.coursesService.createCourseFromScorm(
        dto,
        {
          packageId,
          storageKey,
          manifestTitle: parsed.title,
          activities: parsed.activities,
        },
        requester,
      );
      return { id: course.id };
    } catch (error) {
      await this.deleteUploadedFiles(uploadedKeys);
      throw error;
    }
  }

  async importIntoCourse(
    courseId: string,
    file: Express.Multer.File,
    requester: JwtPayload,
  ): Promise<PackageImportResult> {
    await this.coursesService.validateScormImportTarget(courseId, requester);
    const parsed = await this.parsePackage(file.buffer, file.originalname);
    const packageId = randomUUID();
    const storageKey = `scorm/${packageId}`;
    const uploadedKeys = await this.storeFiles(storageKey, parsed.files);

    try {
      return await this.coursesService.addScormPackageToCourse(
        courseId,
        {
          packageId,
          storageKey,
          manifestTitle: parsed.title,
          activities: parsed.activities,
        },
        requester,
      );
    } catch (error) {
      await this.deleteUploadedFiles(uploadedKeys);
      throw error;
    }
  }

  private async parsePackage(buffer: Buffer, originalName: string): Promise<ParsedPackage> {
    if (!buffer?.length || buffer.length > MAX_ARCHIVE_BYTES) {
      throw new BadRequestException('O pacote SCORM deve ter no máximo 100 MB');
    }

    let zip: yauzl.ZipFile;
    try {
      zip = await yauzl.fromBufferPromise(buffer, {
        lazyEntries: true,
        validateEntrySizes: true,
        strictFileNames: true,
      });
    } catch {
      throw new BadRequestException('O arquivo enviado não é um pacote ZIP válido');
    }

    const files: PackageFile[] = [];
    const normalizedNames = new Set<string>();
    let expandedBytes = 0;

    try {
      if (zip.entryCount > MAX_ENTRIES) {
        throw new BadRequestException('O pacote SCORM excede o limite de 3.000 arquivos');
      }

      for await (const entry of zip.eachEntry()) {
        const relativePath = this.normalizeArchivePath(entry.fileName);
        if (relativePath.endsWith('/')) continue;

        if (files.length >= MAX_ENTRIES) {
          throw new BadRequestException('O pacote SCORM excede o limite de 3.000 arquivos');
        }
        if (entry.isEncrypted() || !entry.canDecodeFileData()) {
          throw new BadRequestException(
            'O pacote contém arquivos criptografados ou não suportados',
          );
        }

        const mode = entry.externalFileAttributes >>> 16;
        if ((mode & 0xf000) === 0xa000) {
          throw new BadRequestException('O pacote SCORM não pode conter links simbólicos');
        }
        if (entry.uncompressedSize > MAX_ENTRY_BYTES) {
          throw new BadRequestException('Um arquivo do pacote excede o limite de 100 MB');
        }

        expandedBytes += entry.uncompressedSize;
        if (expandedBytes > MAX_EXPANDED_BYTES) {
          throw new BadRequestException('O conteúdo descompactado excede o limite de 250 MB');
        }
        if (
          entry.uncompressedSize > 1024 * 1024 &&
          entry.uncompressedSize > Math.max(entry.compressedSize, 1) * 200
        ) {
          throw new BadRequestException('O pacote contém uma taxa de compactação não permitida');
        }

        const collisionKey = relativePath.normalize('NFC').toLocaleLowerCase('en-US');
        if (normalizedNames.has(collisionKey)) {
          throw new BadRequestException('O pacote contém nomes de arquivos duplicados');
        }
        normalizedNames.add(collisionKey);

        const contents = await this.readEntry(zip, entry);
        if (contents.length !== entry.uncompressedSize) {
          throw new BadRequestException('Um arquivo do pacote está incompleto ou corrompido');
        }

        files.push({
          path: relativePath,
          contents,
          mimetype: MIME_TYPES[extname(relativePath).toLowerCase()] ?? 'application/octet-stream',
        });
      }
    } catch (error) {
      zip.close();
      throw error;
    }
    zip.close();

    const manifestFile = files.find((file) => file.path.toLowerCase() === 'imsmanifest.xml');
    if (!manifestFile) {
      throw new BadRequestException('O pacote não contém imsmanifest.xml na raiz');
    }

    const manifest = this.parseManifest(manifestFile.contents.toString('utf8'), originalName);
    const fileNames = new Set(files.map((file) => file.path));
    for (const activity of manifest.activities) {
      if (!fileNames.has(activity.launchPath)) {
        throw new BadRequestException(
          `O arquivo de inicialização "${activity.launchPath}" não foi encontrado no pacote`,
        );
      }
    }

    return { ...manifest, files };
  }

  private parseManifest(xml: string, originalName: string): Omit<ParsedPackage, 'files'> {
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) {
      throw new BadRequestException('O manifesto SCORM contém declarações XML não permitidas');
    }

    let parsed: unknown;
    try {
      parsed = parser.parse(xml);
    } catch {
      throw new BadRequestException('O imsmanifest.xml não é um XML válido');
    }

    const root = this.asRecord(this.asRecord(parsed)?.['manifest']);
    if (!root) throw new BadRequestException('O manifesto SCORM não tem um elemento manifest');

    const schemaVersion = this.readText(this.asRecord(root['metadata'])?.['schemaversion']);
    if (schemaVersion && !schemaVersion.toLowerCase().includes('1.2')) {
      throw new BadRequestException('Apenas pacotes SCORM 1.2 são aceitos');
    }

    const resources = this.asArray(this.asRecord(root['resources'])?.['resource'])
      .map((resource) => this.asRecord(resource))
      .filter((resource): resource is XmlRecord => resource !== null);
    const scoResources = resources.filter((resource) => {
      const scormType =
        this.readAttribute(resource, 'adlcp:scormtype') ??
        this.readAttribute(resource, 'scormtype');
      return scormType?.toLowerCase() === 'sco';
    });

    if (!scoResources.length) {
      throw new BadRequestException('O manifesto não contém atividades SCO SCORM 1.2');
    }

    const resourcesById = new Map(
      scoResources.map((resource) => [this.readAttribute(resource, 'identifier') ?? '', resource]),
    );
    const organizations = this.asArray(this.asRecord(root['organizations'])?.['organization']);
    const organization = this.asRecord(organizations[0]);
    const activities: ScormActivity[] = [];
    const seenIdentifiers = new Set<string>();

    const addItems = (items: unknown): void => {
      for (const candidate of this.asArray(items)) {
        const item = this.asRecord(candidate);
        if (!item) continue;

        const resourceId = this.readAttribute(item, 'identifierref');
        const resource = resourceId ? resourcesById.get(resourceId) : undefined;
        if (resource && !seenIdentifiers.has(resourceId!)) {
          const launchPath = this.normalizeManifestHref(this.readAttribute(resource, 'href') ?? '');
          activities.push({
            identifier: this.readAttribute(item, 'identifier') ?? resourceId!,
            title: this.readText(item['title']) || `Atividade ${activities.length + 1}`,
            launchPath,
          });
          seenIdentifiers.add(resourceId!);
        }

        addItems(item['item']);
      }
    };

    addItems(this.asRecord(organization?.['item']) ?? organization?.['item']);
    for (const resource of scoResources) {
      const identifier = this.readAttribute(resource, 'identifier') ?? '';
      if (identifier && !seenIdentifiers.has(identifier)) {
        activities.push({
          identifier,
          title: this.readText(resource['title']) || `Atividade ${activities.length + 1}`,
          launchPath: this.normalizeManifestHref(this.readAttribute(resource, 'href') ?? ''),
        });
      }
    }

    const manifestTitle =
      this.readText(organization?.['title']) ||
      this.readText(root['title']) ||
      basename(originalName, extname(originalName));

    return { title: manifestTitle, activities };
  }

  private async storeFiles(packageKey: string, files: PackageFile[]): Promise<string[]> {
    const uploadedKeys: string[] = [];
    try {
      for (const file of files) {
        const key = `${packageKey}/${file.path}`;
        await this.storageService.uploadPackageAsset(
          packageKey,
          file.path,
          file.contents,
          file.mimetype,
        );
        uploadedKeys.push(key);
      }
      return uploadedKeys;
    } catch (error) {
      await this.deleteUploadedFiles(uploadedKeys);
      throw error;
    }
  }

  private async deleteUploadedFiles(keys: string[]): Promise<void> {
    const failures: string[] = [];
    for (const key of keys) {
      try {
        await this.storageService.deleteKey(key);
      } catch (error) {
        failures.push(key);
        this.logger.error(`Failed to remove incomplete SCORM package asset ${key}`, error);
      }
    }
    if (failures.length) {
      this.logger.error(`Incomplete SCORM package cleanup left ${failures.length} asset(s)`);
    }
  }

  private normalizeArchivePath(fileName: string): string {
    if (
      !fileName ||
      fileName.includes('\\') ||
      fileName.includes('\0') ||
      fileName.startsWith('/') ||
      /^[a-zA-Z]:/.test(fileName)
    ) {
      throw new BadRequestException('O pacote contém um caminho de arquivo inválido');
    }

    const segments = fileName.split('/');
    if (segments.some((segment) => segment === '..' || segment === '.')) {
      throw new BadRequestException('O pacote contém um caminho de arquivo inválido');
    }

    return segments.filter(Boolean).join('/') + (fileName.endsWith('/') ? '/' : '');
  }

  private normalizeManifestHref(href: string): string {
    if (!href || href.includes('\\') || href.includes('\0')) {
      throw new BadRequestException('O manifesto contém um caminho de inicialização inválido');
    }

    let decodedHref: string;
    try {
      decodedHref = decodeURIComponent(href);
    } catch {
      throw new BadRequestException('O manifesto contém uma URL de inicialização inválida');
    }

    if (/^[a-z][a-z0-9+.-]*:/i.test(decodedHref) || decodedHref.startsWith('//')) {
      throw new BadRequestException('O manifesto não pode apontar para URLs externas');
    }

    const path = decodedHref.split(/[?#]/, 1)[0] ?? '';
    const normalized = this.normalizeArchivePath(path.replace(/^\.\//, ''));
    if (normalized.endsWith('/')) {
      throw new BadRequestException('O manifesto precisa apontar para um arquivo de inicialização');
    }
    return normalized;
  }

  private async readEntry(zip: yauzl.ZipFile, entry: yauzl.Entry): Promise<Buffer> {
    const stream = await zip.openReadStreamPromise(entry);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      if (Buffer.isBuffer(chunk)) {
        chunks.push(chunk);
      } else {
        chunks.push(Buffer.from(chunk));
      }
    }
    return Buffer.concat(chunks);
  }

  private asRecord(value: unknown): XmlRecord | null {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as XmlRecord)
      : null;
  }

  private asArray(value: unknown): unknown[] {
    return value === undefined || value === null ? [] : Array.isArray(value) ? value : [value];
  }

  private readAttribute(record: XmlRecord, name: string): string | null {
    const value = record[`@_${name}`];
    return typeof value === 'string' ? value : null;
  }

  private readText(value: unknown): string {
    if (typeof value === 'string') return value.trim();
    const record = this.asRecord(value);
    return typeof record?.['#text'] === 'string' ? record['#text'].trim() : '';
  }
}
