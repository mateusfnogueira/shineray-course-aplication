import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';

export interface ScormRuntimeState {
  lessonStatus: string | null;
  scoreRaw: number | null;
  scoreMin: number | null;
  scoreMax: number | null;
  totalTimeSeconds: number;
  lessonLocation: string | null;
  suspendData: string | null;
}

interface ScormLaunchPayload extends ScormRuntimeState {
  version: 1;
  expiresAt: number;
  parentOrigin: string;
  launchUrl: string;
  studentId: string;
  studentName: string;
}

@Injectable()
export class ScormRuntimeService {
  constructor(private readonly config: ConfigService) {}

  createLaunchUrl(payload: Omit<ScormLaunchPayload, 'version' | 'expiresAt' | 'parentOrigin'>): {
    url: string;
    contentOrigin: string;
  } {
    const contentBase = this.getContentBase();
    const parentOrigin = this.getParentOrigin();
    const token = this.sign({
      ...payload,
      version: 1,
      expiresAt: Math.floor(Date.now() / 1000) + 60 * 60,
      parentOrigin,
    });

    return {
      url: new URL(`/api/v1/scorm/runtime/${token}`, contentBase).toString(),
      contentOrigin: contentBase.origin,
    };
  }

  buildPackageAssetUrl(storageKey: string, launchPath: string): string {
    const segments = `${storageKey}/${launchPath}`.split('/');
    if (
      segments.some(
        (segment) => !segment || segment === '.' || segment === '..' || segment.includes('\\'),
      )
    ) {
      throw new NotFoundException('Conteúdo SCORM indisponível');
    }

    const assetPath = segments.map((segment) => encodeURIComponent(segment)).join('/');
    return new URL(`/uploads/${assetPath}`, this.getContentBase()).toString();
  }

  renderRuntime(token: string): { html: string; parentOrigin: string } {
    const payload = this.verify(token);
    const serialized = JSON.stringify({
      ...payload,
      launchUrl: payload.launchUrl,
    }).replace(/</g, '\\u003c');

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="referrer" content="no-referrer">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SCORM 1.2 Player</title>
  <style>html,body,#course{width:100%;height:100%;margin:0;border:0}body{overflow:hidden}</style>
</head>
<body>
  <iframe id="course" title="SCORM course content" allow="fullscreen"></iframe>
  <script>
    (function () {
      'use strict';
      var config = ${serialized};
      var values = {
        'cmi.core.lesson_status': config.lessonStatus || 'not attempted',
        'cmi.core.score.raw': config.scoreRaw === null ? '' : String(config.scoreRaw),
        'cmi.core.score.min': config.scoreMin === null ? '' : String(config.scoreMin),
        'cmi.core.score.max': config.scoreMax === null ? '' : String(config.scoreMax),
        'cmi.core.total_time': '',
        'cmi.core.session_time': '0000:00:00.00',
        'cmi.core.lesson_location': config.lessonLocation || '',
        'cmi.suspend_data': config.suspendData || '',
        'cmi.core.entry': config.suspendData ? 'resume' : 'ab-initio',
        'cmi.core.student_id': config.studentId,
        'cmi.core.student_name': config.studentName,
        'cmi.core.credit': 'credit',
        'cmi.core.lesson_mode': 'normal',
        'cmi.core.exit': ''
      };
      var initialSeconds = config.totalTimeSeconds || 0;
      var reportedSessionSeconds = 0;
      var sessionStartedAt = Date.now();
      var initialized = false;
      var lastError = '0';
      var writable = [
        'cmi.core.lesson_status',
        'cmi.core.score.raw',
        'cmi.core.score.min',
        'cmi.core.score.max',
        'cmi.core.session_time',
        'cmi.core.lesson_location',
        'cmi.suspend_data',
        'cmi.core.exit'
      ];
      var lessonStatuses = ['passed', 'completed', 'failed', 'incomplete', 'browsed', 'not attempted'];

      function secondsFromScormTime(value) {
        var match = /^(\\d{1,4}):(\\d{2}):(\\d{2})(?:\\.(\\d{1,2}))?$/.exec(value || '');
        if (!match) return 0;
        return (Number(match[1]) * 3600) + (Number(match[2]) * 60) +
          Number(match[3]) + (Number('0.' + (match[4] || '0')) || 0);
      }

      function scormTimeFromSeconds(seconds) {
        var whole = Math.max(0, Math.floor(seconds));
        var hours = Math.floor(whole / 3600);
        var minutes = Math.floor((whole % 3600) / 60);
        var remainder = whole % 60;
        return String(hours).padStart(4, '0') + ':' +
          String(minutes).padStart(2, '0') + ':' +
          String(remainder).padStart(2, '0') + '.00';
      }

      function commit() {
        if (!initialized) {
          lastError = '301';
          return 'false';
        }
        reportedSessionSeconds = Math.max(
          reportedSessionSeconds,
          secondsFromScormTime(values['cmi.core.session_time'])
        );
        var elapsedSeconds = Math.floor((Date.now() - sessionStartedAt) / 1000);
        var sessionSeconds = Math.max(reportedSessionSeconds, elapsedSeconds);
        values['cmi.core.total_time'] = scormTimeFromSeconds(initialSeconds + sessionSeconds);
        var rawScore = values['cmi.core.score.raw'];
        var minScore = values['cmi.core.score.min'];
        var maxScore = values['cmi.core.score.max'];
        window.parent.postMessage({
          type: 'scorm-commit',
          payload: {
            lessonStatus: values['cmi.core.lesson_status'],
            scoreRaw: rawScore === '' ? null : Number(rawScore),
            scoreMin: minScore === '' ? null : Number(minScore),
            scoreMax: maxScore === '' ? null : Number(maxScore),
            totalTimeSeconds: Math.floor(initialSeconds + sessionSeconds),
            lessonLocation: values['cmi.core.lesson_location'],
            suspendData: values['cmi.suspend_data']
          }
        }, config.parentOrigin);
        lastError = '0';
        return 'true';
      }

      window.API = {
        LMSInitialize: function () {
          initialized = true;
          sessionStartedAt = Date.now();
          reportedSessionSeconds = 0;
          values['cmi.core.total_time'] = scormTimeFromSeconds(initialSeconds);
          lastError = '0';
          return 'true';
        },
        LMSFinish: function () {
          if (!initialized) {
            lastError = '301';
            return 'false';
          }
          commit();
          initialized = false;
          return 'true';
        },
        LMSGetValue: function (element) {
          if (!initialized) {
            lastError = '301';
            return '';
          }
          if (!Object.prototype.hasOwnProperty.call(values, element)) {
            lastError = '201';
            return '';
          }
          lastError = '0';
          return values[element];
        },
        LMSSetValue: function (element, value) {
          if (!initialized) {
            lastError = '301';
            return 'false';
          }
          if (writable.indexOf(element) === -1) {
            lastError = '403';
            return 'false';
          }
          var text = String(value);
          if (
            (element === 'cmi.suspend_data' && text.length > 4096) ||
            (element === 'cmi.core.lesson_location' && text.length > 255) ||
            (element === 'cmi.core.lesson_status' && lessonStatuses.indexOf(text) === -1)
          ) {
            lastError = '405';
            return 'false';
          }
          if (
            element.indexOf('cmi.core.score.') === 0 &&
            text !== '' &&
            !Number.isFinite(Number(text))
          ) {
            lastError = '405';
            return 'false';
          }
          values[element] = text;
          lastError = '0';
          return 'true';
        },
        LMSCommit: function () { return commit(); },
        LMSGetLastError: function () { return lastError; },
        LMSGetErrorString: function (code) { return String(code); },
        LMSGetDiagnostic: function (code) { return String(code); }
      };

      document.getElementById('course').src = config.launchUrl;
    })();
  </script>
</body>
</html>`;
    return { html, parentOrigin: payload.parentOrigin };
  }

  private sign(payload: ScormLaunchPayload): string {
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = this.createSignature(encodedPayload).toString('base64url');
    return `${encodedPayload}.${signature}`;
  }

  private verify(token: string): ScormLaunchPayload {
    const [encodedPayload, encodedSignature, ...extra] = token.split('.');
    if (!encodedPayload || !encodedSignature || extra.length) {
      throw new NotFoundException('Sessão SCORM inválida');
    }

    const signature = Buffer.from(encodedSignature, 'base64url');
    const expected = this.createSignature(encodedPayload);
    if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) {
      throw new NotFoundException('Sessão SCORM inválida');
    }

    let payload: unknown;
    try {
      payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as unknown;
    } catch {
      throw new NotFoundException('Sessão SCORM inválida');
    }

    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('version' in payload) ||
      payload.version !== 1 ||
      !('expiresAt' in payload) ||
      typeof payload.expiresAt !== 'number' ||
      payload.expiresAt <= Math.floor(Date.now() / 1000) ||
      !('parentOrigin' in payload) ||
      typeof payload.parentOrigin !== 'string' ||
      !('launchUrl' in payload) ||
      typeof payload.launchUrl !== 'string'
    ) {
      throw new NotFoundException('Sessão SCORM expirada ou inválida');
    }

    return payload as ScormLaunchPayload;
  }

  private createSignature(payload: string): Buffer {
    const secret = this.config.get<string>('JWT_ACCESS_SECRET');
    if (!secret) throw new BadRequestException('JWT_ACCESS_SECRET não está configurado');
    return createHmac('sha256', secret).update(payload).digest();
  }

  private getContentBase(): URL {
    const configured = this.config.get<string>('SCORM_CONTENT_BASE_URL');
    if (!configured) {
      throw new BadRequestException('SCORM_CONTENT_BASE_URL precisa ser configurado');
    }

    let contentBase: URL;
    try {
      contentBase = new URL(configured);
    } catch {
      throw new BadRequestException('SCORM_CONTENT_BASE_URL precisa ser uma URL válida');
    }

    if (
      !['http:', 'https:'].includes(contentBase.protocol) ||
      contentBase.username ||
      contentBase.password ||
      contentBase.pathname !== '/' ||
      contentBase.search ||
      contentBase.hash
    ) {
      throw new BadRequestException(
        'SCORM_CONTENT_BASE_URL deve conter somente uma origem HTTP(S)',
      );
    }
    return contentBase;
  }

  private getParentOrigin(): string {
    const configured = this.config.get<string>('NEXT_PUBLIC_APP_URL');
    if (!configured) throw new BadRequestException('NEXT_PUBLIC_APP_URL precisa ser configurado');

    try {
      const parent = new URL(configured);
      if (!['http:', 'https:'].includes(parent.protocol)) throw new Error('Invalid protocol');
      return parent.origin;
    } catch {
      throw new BadRequestException('NEXT_PUBLIC_APP_URL precisa ser uma URL válida');
    }
  }
}
