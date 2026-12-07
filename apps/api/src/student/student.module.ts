import { Module } from '@nestjs/common';
import { StudentService } from './student.service';
import { ScormRuntimeController, StudentController } from './student.controller';
import { QuizzesModule } from '../quizzes/quizzes.module';
import { CertificatesModule } from '../certificates/certificates.module';
import { TrailsModule } from '../trails/trails.module';
import { AnnouncementsModule } from '../announcements/announcements.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ScormRuntimeService } from './scorm-runtime.service';

@Module({
  imports: [
    QuizzesModule,
    CertificatesModule,
    TrailsModule,
    AnnouncementsModule,
    NotificationsModule,
  ],
  controllers: [StudentController, ScormRuntimeController],
  providers: [StudentService, ScormRuntimeService],
})
export class StudentModule {}
