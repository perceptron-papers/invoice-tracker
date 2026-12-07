import { NextResponse } from "next/server";
import postgres from "postgres";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const form = await req.formData();
  const clientName = String(form.get("client_name") ?? "").trim();
  const amountRaw = String(form.get("amount") ?? "").trim();
  const dueDate = String(form.get("due_date") ?? "").trim();
  const status = String(form.get("status") ?? "unpaid");

  const amount = Number(amountRaw);
  if (!clientName || !Number.isFinite(amount) || amount < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return NextResponse.json({ error: "client_name, a non-negative amount, and due_date (YYYY-MM-DD) are required" }, { status: 400 });
  }
  if (status !== "unpaid" && status !== "paid") {
    return NextResponse.json({ error: "status must be unpaid or paid" }, { status: 400 });
  }

  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Missing DATABASE_URL");
  const client = postgres(url, { max: 1 });
  try {
    await client`
      INSERT INTO invoices (client_name, amount_cents, due_date, status)
      VALUES (${clientName}, ${Math.round(amount * 100)}, ${dueDate}, ${status})
    `;
  } finally {
    await client.end();
  }
  return NextResponse.redirect(new URL("/", req.url), 303);
}
