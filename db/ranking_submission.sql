-- Rankings exported from /order. See lib/rankingRounds.ts for when they are saved.
-- There is no migration system: run this by hand against the site's database.
-- On MariaDB, JSON is an alias for LONGTEXT, so JSON columns are read back as strings.
CREATE TABLE ranking_submission (
  browser_id CHAR(36)    NOT NULL,
  ay         VARCHAR(9)  NOT NULL,
  sem        TINYINT     NOT NULL,
  round      TINYINT     NOT NULL,
  choices    JSON        NOT NULL,
  outcome    JSON        NULL,
  faculty    VARCHAR(60) NULL,
  study_year TINYINT     NULL,
  created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (browser_id, ay, sem, round)
);
