import { pgTable, text, timestamp, index, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { user } from "./auth-schema";

export const cvs = pgTable(
  "cvs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    templateId: text("template_id").notNull().default("modern-single"),
    /** The full structured CV document, stored as JSON. */
    content: jsonb("content").notNull(),
    /** Optional label of the role this version was tailored for. */
    targetRole: text("target_role"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("cvs_user_id_idx").on(table.userId)],
);

export const cvsRelations = relations(cvs, ({ one }) => ({
  user: one(user, { fields: [cvs.userId], references: [user.id] }),
}));

export type CvRow = typeof cvs.$inferSelect;
export type NewCvRow = typeof cvs.$inferInsert;
