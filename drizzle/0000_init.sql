CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS demo_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(255) NOT NULL,
  role varchar(64) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT demo_users_full_name_non_empty CHECK (length(trim(full_name)) > 0),
  CONSTRAINT demo_users_role_non_empty CHECK (length(trim(role)) > 0)
);
CREATE INDEX IF NOT EXISTS demo_users_is_active_idx ON demo_users(is_active);
CREATE INDEX IF NOT EXISTS demo_users_lower_full_name_idx ON demo_users((lower(full_name)));

CREATE TABLE IF NOT EXISTS work_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(255) NOT NULL,
  default_unit varchar(32) NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT work_types_name_non_empty CHECK (length(trim(name)) > 0),
  CONSTRAINT work_types_default_unit_non_empty CHECK (length(trim(default_unit)) > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS work_types_lower_name_uidx ON work_types((lower(name)));
CREATE INDEX IF NOT EXISTS work_types_is_active_idx ON work_types(is_active);

CREATE TABLE IF NOT EXISTS journal_state (
  scope varchar(64) PRIMARY KEY,
  revision bigint NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS work_log_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  work_date date NOT NULL,
  work_type_id uuid NOT NULL REFERENCES work_types(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  volume numeric(12,3) NOT NULL,
  unit varchar(32) NOT NULL,
  executor_full_name varchar(255) NOT NULL,
  notes text NULL,
  created_by_user_id uuid NOT NULL REFERENCES demo_users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  updated_by_user_id uuid NULL REFERENCES demo_users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT work_log_entries_volume_positive CHECK (volume > 0),
  CONSTRAINT work_log_entries_version_positive CHECK (version > 0),
  CONSTRAINT work_log_entries_unit_non_empty CHECK (length(trim(unit)) > 0),
  CONSTRAINT work_log_entries_executor_non_empty CHECK (length(trim(executor_full_name)) > 0)
);
CREATE INDEX IF NOT EXISTS work_log_entries_work_date_created_at_idx ON work_log_entries(work_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS work_log_entries_work_type_id_idx ON work_log_entries(work_type_id);
CREATE INDEX IF NOT EXISTS work_log_entries_created_by_user_id_idx ON work_log_entries(created_by_user_id);
CREATE INDEX IF NOT EXISTS work_log_entries_updated_by_user_id_idx ON work_log_entries(updated_by_user_id);
CREATE INDEX IF NOT EXISTS work_log_entries_executor_full_name_idx ON work_log_entries(executor_full_name);
