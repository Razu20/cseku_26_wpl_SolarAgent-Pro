ALTER TABLE orders ADD COLUMN IF NOT EXISTS completion_feedback text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at timestamp with time zone;
CREATE TABLE IF NOT EXISTS existing_works (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL, description text NOT NULL, location text NOT NULL,
  project_type text NOT NULL, image text NOT NULL, capacity text, completed_on text,
  published boolean NOT NULL DEFAULT false, sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone DEFAULT now(), updated_at timestamp with time zone DEFAULT now()
);
CREATE TABLE IF NOT EXISTS technician_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id),
  technician_id uuid NOT NULL REFERENCES technicians(id),
  customer_id uuid NOT NULL REFERENCES users(id),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  feedback text NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);
CREATE INDEX IF NOT EXISTS technician_reviews_technician_idx ON technician_reviews(technician_id);
CREATE INDEX IF NOT EXISTS orders_active_technician_idx ON orders(technician_id) WHERE status NOT IN ('completed', 'cancelled', 'refunded');
