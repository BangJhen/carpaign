import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { readFile } from "node:fs/promises";
import postgres from "postgres";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL belum diatur.");

const sql = postgres(process.env.DATABASE_URL, {
  ssl: "require",
  prepare: false,
  max: 1,
});

try {
  await sql.begin(async (transaction) => {
    for (const file of [
      "0002_demo_escrow_leads.sql",
      "0003_midtrans_campaign_payments.sql",
      "0004_submissions_creator_wallets.sql",
      "0005_creator_bio_layout.sql",
      "0006_submission_reported_views.sql",
    ]) {
      const source = await readFile(new URL(`../drizzle/${file}`, import.meta.url), "utf8");
      const statements = source.split("--> statement-breakpoint").map((part) => part.trim()).filter(Boolean);
      for (const statement of statements) await transaction.unsafe(statement);
    }
  });
  console.log("Tabel simulasi, prospek, dan pembayaran Midtrans siap.");
} finally {
  await sql.end();
}
