import { Module } from '@nestjs/common';
import { CoursesService } from './courses.service';
import { CoursesController } from './courses.controller';
import { ScormImportService } from './scorm-import.service';

@Module({
  controllers: [CoursesController],
  providers: [CoursesService, ScormImportService],
  exports: [CoursesService],
})
export class CoursesModule {}
