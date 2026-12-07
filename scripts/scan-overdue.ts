import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("Missing DATABASE_URL. floo injects managed Postgres credentials into the service.");
}

const client = postgres(url, { max: 1 });
try {
  const inserted = await client<{ invoice_id: number; client_name: string; due_date: string }[]>`
    INSERT INTO overdue_alerts (invoice_id, client_name, amount_cents, due_date)
    SELECT id, client_name, amount_cents, due_date
    FROM invoices
    WHERE status = 'unpaid' AND due_date < CURRENT_DATE
    ON CONFLICT (invoice_id) DO NOTHING
    RETURNING invoice_id, client_name, due_date
  `;
  for (const row of inserted) {
    console.log(`overdue-scan: NEW ALERT invoice #${row.invoice_id} (${row.client_name}, due ${row.due_date})`);
  }
  console.log(`overdue-scan OK: ${inserted.length} newly overdue invoice(s) alerted`);
} finally {
  await client.end();
}
