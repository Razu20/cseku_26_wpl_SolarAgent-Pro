CREATE TABLE IF NOT EXISTS supplier_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES users(id),
  company_id uuid NOT NULL REFERENCES companies(id),
  kind text NOT NULL CHECK (kind IN ('equipment', 'project')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  details jsonb NOT NULL,
  review_note text,
  reviewed_by uuid REFERENCES users(id),
  reviewed_at timestamp with time zone,
  product_id uuid REFERENCES product_catalog(id),
  created_at timestamp with time zone DEFAULT now()
);
CREATE INDEX IF NOT EXISTS supplier_submissions_supplier_idx ON supplier_submissions(supplier_id);
CREATE INDEX IF NOT EXISTS supplier_submissions_status_idx ON supplier_submissions(status);
