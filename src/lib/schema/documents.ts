import { pgTable, text, integer, timestamp, index } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { user } from "./auth-schema";

export const documents = pgTable(
  "documents",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    tool: text("tool").notNull(),
    toolLabel: text("tool_label").notNull(),
    size: integer("size").notNull().default(0),
    pages: integer("pages"),
    status: text("status").notNull().default("completed"),
    note: text("note"),
    preview: text("preview"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("documents_user_id_idx").on(table.userId)],
);

export const documentsRelations = relations(documents, ({ one }) => ({
  user: one(user, { fields: [documents.userId], references: [user.id] }),
}));

export type DocumentRow = typeof documents.$inferSelect;
export type NewDocumentRow = typeof documents.$inferInsert;
