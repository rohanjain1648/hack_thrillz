import { 
  users, 
  memoryThreads, 
  memoryResponses, 
  heartEchoes,
  type User, 
  type InsertUser,
  type MemoryThread,
  type InsertMemoryThread,
  type MemoryResponse,
  type InsertMemoryResponse,
  type HeartEcho,
  type InsertHeartEcho
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserBySessionId(sessionId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Memory Thread methods
  createMemoryThread(thread: InsertMemoryThread): Promise<MemoryThread>;
  getMemoryThreadsNearLocation(lat: number, lng: number, radiusKm: number): Promise<(MemoryThread & { responseCount: number; heartEchoCount: number })[]>;
  getMemoryThread(id: string): Promise<MemoryThread | undefined>;
  deleteExpiredThreads(): Promise<void>;

  // Memory Response methods
  createMemoryResponse(response: InsertMemoryResponse): Promise<MemoryResponse>;
  getResponsesForThread(threadId: string): Promise<(MemoryResponse & { heartEchoCount: number })[]>;

  // Heart Echo methods
  createHeartEcho(heartEcho: InsertHeartEcho): Promise<HeartEcho>;
  getHeartEchosForThread(threadId: string): Promise<HeartEcho[]>;
  hasUserHeartEchoed(userId: string, threadId?: string, responseId?: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserBySessionId(sessionId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.sessionId, sessionId));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async createMemoryThread(insertThread: InsertMemoryThread): Promise<MemoryThread> {
    // Calculate next sunrise for expiration
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(6, 0, 0, 0); // Approximate sunrise time, could be improved with actual solar calculations

    const [thread] = await db
      .insert(memoryThreads)
      .values({
        ...insertThread,
        expiresAt: tomorrow,
      })
      .returning();
    return thread;
  }

  async getMemoryThreadsNearLocation(lat: number, lng: number, radiusKm: number): Promise<(MemoryThread & { responseCount: number; heartEchoCount: number })[]> {
    // Simple bounding box calculation for proximity
    const latDelta = radiusKm / 111.32; // rough conversion
    const lngDelta = radiusKm / (111.32 * Math.cos(lat * Math.PI / 180));

    const threads = await db
      .select({
        id: memoryThreads.id,
        prompt: memoryThreads.prompt,
        latitude: memoryThreads.latitude,
        longitude: memoryThreads.longitude,
        locationName: memoryThreads.locationName,
        userId: memoryThreads.userId,
        createdAt: memoryThreads.createdAt,
        expiresAt: memoryThreads.expiresAt,
        responseCount: sql<number>`count(distinct ${memoryResponses.id})::int`,
        heartEchoCount: sql<number>`count(distinct ${heartEchoes.id})::int`,
      })
      .from(memoryThreads)
      .leftJoin(memoryResponses, eq(memoryThreads.id, memoryResponses.threadId))
      .leftJoin(heartEchoes, eq(memoryThreads.id, heartEchoes.threadId))
      .where(
        and(
          gte(memoryThreads.expiresAt, new Date()),
          gte(memoryThreads.latitude, lat - latDelta),
          gte(sql`${memoryThreads.latitude}`, lat - latDelta),
          gte(sql`${lat + latDelta}`, memoryThreads.latitude),
          gte(memoryThreads.longitude, lng - lngDelta),
          gte(sql`${lng + lngDelta}`, memoryThreads.longitude)
        )
      )
      .groupBy(memoryThreads.id)
      .orderBy(desc(memoryThreads.createdAt));

    return threads;
  }

  async getMemoryThread(id: string): Promise<MemoryThread | undefined> {
    const [thread] = await db.select().from(memoryThreads).where(eq(memoryThreads.id, id));
    return thread || undefined;
  }

  async deleteExpiredThreads(): Promise<void> {
    await db.delete(memoryThreads).where(sql`${memoryThreads.expiresAt} < NOW()`);
  }

  async createMemoryResponse(insertResponse: InsertMemoryResponse): Promise<MemoryResponse> {
    const [response] = await db
      .insert(memoryResponses)
      .values(insertResponse)
      .returning();
    return response;
  }

  async getResponsesForThread(threadId: string): Promise<(MemoryResponse & { heartEchoCount: number })[]> {
    const responses = await db
      .select({
        id: memoryResponses.id,
        threadId: memoryResponses.threadId,
        response: memoryResponses.response,
        userId: memoryResponses.userId,
        createdAt: memoryResponses.createdAt,
        heartEchoCount: sql<number>`count(${heartEchoes.id})::int`,
      })
      .from(memoryResponses)
      .leftJoin(heartEchoes, eq(memoryResponses.id, heartEchoes.responseId))
      .where(eq(memoryResponses.threadId, threadId))
      .groupBy(memoryResponses.id)
      .orderBy(desc(memoryResponses.createdAt));

    return responses;
  }

  async createHeartEcho(insertHeartEcho: InsertHeartEcho): Promise<HeartEcho> {
    const [heartEcho] = await db
      .insert(heartEchoes)
      .values(insertHeartEcho)
      .returning();
    return heartEcho;
  }

  async getHeartEchosForThread(threadId: string): Promise<HeartEcho[]> {
    return await db
      .select()
      .from(heartEchoes)
      .where(eq(heartEchoes.threadId, threadId))
      .orderBy(desc(heartEchoes.createdAt));
  }

  async hasUserHeartEchoed(userId: string, threadId?: string, responseId?: string): Promise<boolean> {
    const conditions = [eq(heartEchoes.userId, userId)];
    
    if (threadId) {
      conditions.push(eq(heartEchoes.threadId, threadId));
    }
    
    if (responseId) {
      conditions.push(eq(heartEchoes.responseId, responseId));
    }

    const [echo] = await db
      .select()
      .from(heartEchoes)
      .where(and(...conditions));
    
    return !!echo;
  }
}

export const storage = new DatabaseStorage();
