import postgres from "postgres";

export const dynamic = "force-dynamic";

type InvoiceRow = {
  id: number;
  client_name: string;
  amount_cents: number;
  due_date: string;
  stored_status: string;
  display_status: "paid" | "overdue" | "unpaid";
  is_overdue: boolean;
  created_at: string;
};

type AlertRow = {
  id: number;
  invoice_id: number;
  client_name: string;
  amount_cents: number;
  due_date: string;
  detected_at: string;
};

function dollars(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> = {
  paid: { bg: "#eaf7ee", fg: "#1b7a43", label: "PAID" },
  overdue: { bg: "#fdecea", fg: "#b00020", label: "OVERDUE" },
  unpaid: { bg: "#fff8e1", fg: "#8d6e00", label: "UNPAID" },
};

export default async function Home() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  const client = postgres(url, { max: 1 });
  let invoices: InvoiceRow[] = [];
  let alerts: AlertRow[] = [];
  let today = "";
  try {
    invoices = await client<InvoiceRow[]>`
      SELECT id, client_name, amount_cents, due_date::text AS due_date,
             status AS stored_status,
             CASE WHEN status = 'paid' THEN 'paid'
                  WHEN due_date < CURRENT_DATE THEN 'overdue'
                  ELSE 'unpaid' END AS display_status,
             (status = 'unpaid' AND due_date < CURRENT_DATE) AS is_overdue,
             created_at::text AS created_at
      FROM invoices
      ORDER BY due_date ASC, id ASC
    `;
    alerts = await client<AlertRow[]>`
      SELECT id, invoice_id, client_name, amount_cents, due_date::text AS due_date, detected_at::text AS detected_at
      FROM overdue_alerts
      ORDER BY detected_at DESC, id DESC
    `;
    const t = await client<{ today: string }[]>`SELECT CURRENT_DATE::text AS today`;
    today = t[0].today;
  } finally {
    await client.end();
  }

  const overdueCount = invoices.filter((i) => i.is_overdue).length;
  const outstanding = invoices.filter((i) => i.stored_status === "unpaid").reduce((s, i) => s + i.amount_cents, 0);

  return (
    <main style={{ fontFamily: "system-ui, sans-serif", margin: "2rem auto", maxWidth: 760, padding: "0 1rem" }}>
      <h1>Invoice tracker</h1>
      <p>
        Today (database date): {today}. {invoices.length} invoice(s), {overdueCount} overdue, {dollars(outstanding)}{" "}
        outstanding.
      </p>

      <h2>Add an invoice</h2>
      <form method="post" action="/api/invoices" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        <input name="client_name" placeholder="Client name" required style={{ padding: "0.4rem" }} />
        <input name="amount" placeholder="Amount (e.g. 1250.00)" required inputMode="decimal" style={{ padding: "0.4rem", width: 160 }} />
        <input name="due_date" type="date" required style={{ padding: "0.4rem" }} />
        <select name="status" defaultValue="unpaid" style={{ padding: "0.4rem" }}>
          <option value="unpaid">unpaid</option>
          <option value="paid">paid</option>
        </select>
        <button type="submit" style={{ padding: "0.4rem 1rem" }}>Create invoice</button>
      </form>

      <h2>Invoices (by due date)</h2>
      <table style={{ borderCollapse: "collapse", width: "100%" }}>
        <thead>
          <tr>
            <th style={{ borderBottom: "1px solid #999", textAlign: "left" }}>#</th>
            <th style={{ borderBottom: "1px solid #999", textAlign: "left" }}>Client</th>
            <th style={{ borderBottom: "1px solid #999", textAlign: "right" }}>Amount</th>
            <th style={{ borderBottom: "1px solid #999", textAlign: "left" }}>Due</th>
            <th style={{ borderBottom: "1px solid #999", textAlign: "left" }}>Status</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => {
            const s = STATUS_STYLE[inv.display_status];
            return (
              <tr key={inv.id} style={inv.is_overdue ? { background: "#fdf3f2" } : undefined}>
                <td>{inv.id}</td>
                <td>{inv.client_name}</td>
                <td style={{ textAlign: "right" }}>{dollars(inv.amount_cents)}</td>
                <td>{inv.due_date}</td>
                <td>
                  <span style={{ background: s.bg, color: s.fg, padding: "0.1rem 0.5rem", borderRadius: 4, fontWeight: 600 }}>
                    {s.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <h2>Overdue alerts</h2>
      {alerts.length === 0 ? (
        <p>No overdue alerts recorded yet. The daily overdue-scan job writes one row per newly overdue invoice.</p>
      ) : (
        <ul>
          {alerts.map((a) => (
            <li key={a.id}>
              Invoice #{a.invoice_id} ({a.client_name}, {dollars(a.amount_cents)}, due {a.due_date}) flagged overdue at{" "}
              {a.detected_at}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
