import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, real, integer, uuid, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: text("session_id").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const memoryThreads = pgTable("memory_threads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  prompt: text("prompt").notNull(),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  locationName: text("location_name"),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
});

export const memoryResponses = pgTable("memory_responses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: varchar("thread_id").notNull().references(() => memoryThreads.id, { onDelete: 'cascade' }),
  response: text("response").notNull(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const heartEchoes = pgTable("heart_echoes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  threadId: varchar("thread_id").references(() => memoryThreads.id, { onDelete: 'cascade' }),
  responseId: varchar("response_id").references(() => memoryResponses.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userRelations = relations(users, ({ many }) => ({
  memoryThreads: many(memoryThreads),
  memoryResponses: many(memoryResponses),
  heartEchoes: many(heartEchoes),
}));

export const memoryThreadsRelations = relations(memoryThreads, ({ one, many }) => ({
  user: one(users, {
    fields: [memoryThreads.userId],
    references: [users.id],
  }),
  responses: many(memoryResponses),
  heartEchoes: many(heartEchoes),
}));

export const memoryResponsesRelations = relations(memoryResponses, ({ one, many }) => ({
  thread: one(memoryThreads, {
    fields: [memoryResponses.threadId],
    references: [memoryThreads.id],
  }),
  user: one(users, {
    fields: [memoryResponses.userId],
    references: [users.id],
  }),
  heartEchoes: many(heartEchoes),
}));

export const heartEchoesRelations = relations(heartEchoes, ({ one }) => ({
  thread: one(memoryThreads, {
    fields: [heartEchoes.threadId],
    references: [memoryThreads.id],
  }),
  response: one(memoryResponses, {
    fields: [heartEchoes.responseId],
    references: [memoryResponses.id],
  }),
  user: one(users, {
    fields: [heartEchoes.userId],
    references: [users.id],
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertMemoryThreadSchema = createInsertSchema(memoryThreads).omit({ id: true, createdAt: true, expiresAt: true });
export const insertMemoryResponseSchema = createInsertSchema(memoryResponses).omit({ id: true, createdAt: true });
export const insertHeartEchoSchema = createInsertSchema(heartEchoes).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertMemoryThread = z.infer<typeof insertMemoryThreadSchema>;
export type InsertMemoryResponse = z.infer<typeof insertMemoryResponseSchema>;
export type InsertHeartEcho = z.infer<typeof insertHeartEchoSchema>;

export type User = typeof users.$inferSelect;
export type MemoryThread = typeof memoryThreads.$inferSelect;
export type MemoryResponse = typeof memoryResponses.$inferSelect;
export type HeartEcho = typeof heartEchoes.$inferSelect;
