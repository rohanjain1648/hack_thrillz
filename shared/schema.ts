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

export const moodAnalyses = pgTable("mood_analyses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  emotion: text("emotion").notNull(),
  intensity: real("intensity").notNull(),
  confidence: real("confidence").notNull(),
  keywords: text("keywords").array(),
  description: text("description").notNull(),
  inputText: text("input_text"),
  inputType: text("input_type").notNull(), // 'text' or 'voice'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const coupleConnections = pgTable("couple_connections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  user1Id: varchar("user1_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  user2Id: varchar("user2_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  connectionCode: text("connection_code").notNull().unique(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const moodBlends = pgTable("mood_blends", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  connectionId: varchar("connection_id").notNull().references(() => coupleConnections.id, { onDelete: 'cascade' }),
  mood1Id: varchar("mood1_id").notNull().references(() => moodAnalyses.id, { onDelete: 'cascade' }),
  mood2Id: varchar("mood2_id").notNull().references(() => moodAnalyses.id, { onDelete: 'cascade' }),
  blendedMood: text("blended_mood").notNull(),
  explanation: text("explanation").notNull(),
  conversationStarters: text("conversation_starters").array(),
  activities: text("activities").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userRelations = relations(users, ({ many }) => ({
  memoryThreads: many(memoryThreads),
  memoryResponses: many(memoryResponses),
  heartEchoes: many(heartEchoes),
  moodAnalyses: many(moodAnalyses),
  coupleConnections1: many(coupleConnections, { relationName: "user1" }),
  coupleConnections2: many(coupleConnections, { relationName: "user2" }),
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

export const moodAnalysesRelations = relations(moodAnalyses, ({ one, many }) => ({
  user: one(users, {
    fields: [moodAnalyses.userId],
    references: [users.id],
  }),
  moodBlends1: many(moodBlends, { relationName: "mood1" }),
  moodBlends2: many(moodBlends, { relationName: "mood2" }),
}));

export const coupleConnectionsRelations = relations(coupleConnections, ({ one, many }) => ({
  user1: one(users, {
    fields: [coupleConnections.user1Id],
    references: [users.id],
    relationName: "user1",
  }),
  user2: one(users, {
    fields: [coupleConnections.user2Id],
    references: [users.id],
    relationName: "user2",
  }),
  moodBlends: many(moodBlends),
}));

export const moodBlendsRelations = relations(moodBlends, ({ one }) => ({
  connection: one(coupleConnections, {
    fields: [moodBlends.connectionId],
    references: [coupleConnections.id],
  }),
  mood1: one(moodAnalyses, {
    fields: [moodBlends.mood1Id],
    references: [moodAnalyses.id],
    relationName: "mood1",
  }),
  mood2: one(moodAnalyses, {
    fields: [moodBlends.mood2Id],
    references: [moodAnalyses.id],
    relationName: "mood2",
  }),
}));

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertMemoryThreadSchema = createInsertSchema(memoryThreads).omit({ id: true, createdAt: true, expiresAt: true });
export const insertMemoryResponseSchema = createInsertSchema(memoryResponses).omit({ id: true, createdAt: true });
export const insertHeartEchoSchema = createInsertSchema(heartEchoes).omit({ id: true, createdAt: true });
export const insertMoodAnalysisSchema = createInsertSchema(moodAnalyses).omit({ id: true, createdAt: true });
export const insertCoupleConnectionSchema = createInsertSchema(coupleConnections).omit({ id: true, createdAt: true });
export const insertMoodBlendSchema = createInsertSchema(moodBlends).omit({ id: true, createdAt: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertMemoryThread = z.infer<typeof insertMemoryThreadSchema>;
export type InsertMemoryResponse = z.infer<typeof insertMemoryResponseSchema>;
export type InsertHeartEcho = z.infer<typeof insertHeartEchoSchema>;
export type InsertMoodAnalysis = z.infer<typeof insertMoodAnalysisSchema>;
export type InsertCoupleConnection = z.infer<typeof insertCoupleConnectionSchema>;
export type InsertMoodBlend = z.infer<typeof insertMoodBlendSchema>;

export type User = typeof users.$inferSelect;
export type MemoryThread = typeof memoryThreads.$inferSelect;
export type MemoryResponse = typeof memoryResponses.$inferSelect;
export type HeartEcho = typeof heartEchoes.$inferSelect;
export type MoodAnalysis = typeof moodAnalyses.$inferSelect;
export type CoupleConnection = typeof coupleConnections.$inferSelect;
export type MoodBlend = typeof moodBlends.$inferSelect;
