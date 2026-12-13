-- Additive Phase 1 schema. Apply only after review and backup; never at startup.
CREATE TABLE office_business (
 owner BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
 name VARCHAR(120) NOT NULL DEFAULT 'Bellagio Consultants', address TEXT NOT NULL DEFAULT '',
 phone VARCHAR(40) NOT NULL DEFAULT '', ntn VARCHAR(40) NOT NULL DEFAULT '',
 updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE office_customers (
 id BIGSERIAL PRIMARY KEY, owner BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 name VARCHAR(120) NOT NULL, normalized_name TEXT NOT NULL, phone VARCHAR(40) NOT NULL DEFAULT '',
 cnic VARCHAR(15) NOT NULL DEFAULT '', address VARCHAR(500) NOT NULL DEFAULT '', notes VARCHAR(2000) NOT NULL DEFAULT '',
 is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(owner,id)
);
CREATE INDEX office_customer_owner_name ON office_customers(owner,normalized_name);
CREATE TABLE office_entries (
 id BIGSERIAL PRIMARY KEY, owner BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 customer BIGINT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('charge','payment')),
 date DATE NOT NULL, amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
 method VARCHAR(30) NOT NULL DEFAULT '', ref VARCHAR(60) NOT NULL DEFAULT '', description VARCHAR(300) NOT NULL,
 source_type VARCHAR(30) NOT NULL DEFAULT '', source_id VARCHAR(80) NOT NULL DEFAULT '',
 voided_at TIMESTAMPTZ, voided_by BIGINT REFERENCES users(id), void_reason VARCHAR(300) NOT NULL DEFAULT '',
 created_by BIGINT NOT NULL REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(owner,customer) REFERENCES office_customers(owner,id) ON DELETE RESTRICT
);
CREATE INDEX office_entry_register ON office_entries(owner,customer,date,id);
CREATE UNIQUE INDEX office_ledger_one_live_posting ON office_entries(owner,source_type,source_id)
 WHERE voided_at IS NULL AND source_type<>'';
REVOKE ALL ON TABLE office_business,office_customers,office_entries FROM PUBLIC;
REVOKE ALL ON SEQUENCE office_customers_id_seq,office_entries_id_seq FROM PUBLIC;
DO $$ DECLARE r TEXT; t TEXT; BEGIN
 FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname=r) THEN
   FOREACH t IN ARRAY ARRAY['office_business','office_customers','office_entries'] LOOP
    EXECUTE format('REVOKE ALL ON TABLE %I FROM %I',t,r);
   END LOOP;
   FOREACH t IN ARRAY ARRAY['office_customers_id_seq','office_entries_id_seq'] LOOP
    EXECUTE format('REVOKE ALL ON SEQUENCE %I FROM %I',t,r);
   END LOOP;
  END IF;
 END LOOP;
END $$;
