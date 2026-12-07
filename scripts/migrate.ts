import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("Missing DATABASE_URL. floo injects managed Postgres credentials into the service.");
}

const client = postgres(url, { max: 1 });
try {
  await client`
    CREATE TABLE IF NOT EXISTS invoices (
      id serial PRIMARY KEY,
      client_name text NOT NULL,
      amount_cents integer NOT NULL CHECK (amount_cents >= 0),
      due_date date NOT NULL,
      status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid')),
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  await client`
    CREATE TABLE IF NOT EXISTS overdue_alerts (
      id serial PRIMARY KEY,
      invoice_id integer NOT NULL UNIQUE REFERENCES invoices(id),
      client_name text NOT NULL,
      amount_cents integer NOT NULL,
      due_date date NOT NULL,
      detected_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  console.log("migrate: invoices and overdue_alerts tables ready");
} finally {
  await client.end();
}
