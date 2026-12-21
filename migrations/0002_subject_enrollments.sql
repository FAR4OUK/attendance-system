CREATE TABLE subject_enrollments (
  subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  college_id TEXT NOT NULL,
  name TEXT NOT NULL,
  section INTEGER,
  PRIMARY KEY (subject_id, college_id)
);
CREATE INDEX subject_enrollments_student ON subject_enrollments (college_id);
