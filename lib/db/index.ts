import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import type { ScanResult } from "../scanner/types";
import { scans, type ScanRow } from "./schema";

let _client: ReturnType<typeof postgres> | null = null;
let _db: ReturnType<typeof drizzle> | null = null;

function getDb() {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL not set");
  _client = postgres(url, { prepare: false });
  _db = drizzle(_client);
  return _db;
}

export async function getCachedScan(mint: string): Promise<ScanRow | null> {
  const db = getDb();
  const rows = await db.select().from(scans).where(eq(scans.mint, mint)).limit(1);
  return rows[0] ?? null;
}

export async function saveScan(result: ScanResult): Promise<void> {
  const db = getDb();
  await db
    .insert(scans)
    .values({
      mint: result.mint,
      score: result.score,
      grade: result.grade,
      result: result as unknown as Record<string, unknown>,
    })
    .onConflictDoUpdate({
      target: scans.mint,
      set: {
        score: result.score,
        grade: result.grade,
        result: result as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      },
    });
}

export function isCacheFresh(row: ScanRow, ttlSeconds: number): boolean {
  const age = (Date.now() - new Date(row.updatedAt).getTime()) / 1000;
  return age < ttlSeconds;
}
