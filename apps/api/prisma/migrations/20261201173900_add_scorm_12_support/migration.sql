ALTER TYPE "LessonType" ADD VALUE 'SCORM';

CREATE TABLE "scorm_packages" (
    "id" TEXT NOT NULL,
    "course_id" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "manifest_title" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT '1.2',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scorm_packages_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "scorm_packages_course_id_idx" ON "scorm_packages"("course_id");

ALTER TABLE "lessons"
    ADD COLUMN "scorm_package_id" TEXT,
    ADD COLUMN "scorm_identifier" TEXT,
    ADD COLUMN "scorm_launch_url" TEXT;

ALTER TABLE "lesson_progress"
    ADD COLUMN "scorm_lesson_status" TEXT,
    ADD COLUMN "scorm_score_raw" DECIMAL(8,3),
    ADD COLUMN "scorm_score_min" DECIMAL(8,3),
    ADD COLUMN "scorm_score_max" DECIMAL(8,3),
    ADD COLUMN "scorm_total_time_seconds" INTEGER,
    ADD COLUMN "scorm_lesson_location" VARCHAR(255),
    ADD COLUMN "scorm_suspend_data" VARCHAR(4096);

ALTER TABLE "scorm_packages"
    ADD CONSTRAINT "scorm_packages_course_id_fkey"
    FOREIGN KEY ("course_id") REFERENCES "courses"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "lessons"
    ADD CONSTRAINT "lessons_scorm_package_id_fkey"
    FOREIGN KEY ("scorm_package_id") REFERENCES "scorm_packages"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
