import { pgTable, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

export const scans = pgTable("scans", {
  mint: text("mint").primaryKey(),
  score: integer("score").notNull(),
  grade: text("grade").notNull(),
  result: jsonb("result").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ScanRow = typeof scans.$inferSelect;
export type NewScanRow = typeof scans.$inferInsert;
