import { ConfigService } from '@nestjs/config';
import { NotFoundException } from '@nestjs/common';
import { ScormRuntimeService } from '../scorm-runtime.service';

describe('ScormRuntimeService', () => {
  const service = new ScormRuntimeService(
    new ConfigService({
      JWT_ACCESS_SECRET: 'test-secret',
      SCORM_CONTENT_BASE_URL: 'http://127.0.0.1:3001',
      NEXT_PUBLIC_APP_URL: 'http://localhost:3000',
    }),
  );

  it('creates a signed SCORM 1.2 runtime with the saved status and isolated parent origin', () => {
    const launch = service.createLaunchUrl({
      launchUrl: 'http://127.0.0.1:3001/uploads/scorm/package/sco/index.html',
      studentId: 'student-id',
      studentName: 'Test Student',
      lessonStatus: 'incomplete',
      scoreRaw: 65,
      scoreMin: 0,
      scoreMax: 100,
      totalTimeSeconds: 120,
      lessonLocation: 'page-2',
      suspendData: 'resume-here',
    });
    const token = new URL(launch.url).pathname.split('/').pop();

    expect(launch.contentOrigin).toBe('http://127.0.0.1:3001');
    expect(token).toBeDefined();
    const document = service.renderRuntime(token ?? '');
    expect(document.parentOrigin).toBe('http://localhost:3000');
    expect(document.html).toContain('window.API');
    expect(document.html).toContain('LMSCommit');
    expect(document.html).toContain('incomplete');
    expect(document.html).toContain('resume-here');
  });

  it('rejects invalid signatures and package paths outside the bucket root', () => {
    expect(() => service.renderRuntime('invalid.token')).toThrow(NotFoundException);
    expect(() => service.buildPackageAssetUrl('scorm/package', '../outside.html')).toThrow(
      NotFoundException,
    );
  });
});
