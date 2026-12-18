import { sqliteTable, text, integer, uniqueIndex, primaryKey } from "drizzle-orm/sqlite-core";

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  startedAt: integer("started_at"),
  generation: integer("generation").notNull().default(0),
});
export const participants = sqliteTable("participants", {
  id: text("id").primaryKey(),
  eventId: text("event_id").notNull().references(() => events.id),
  name: text("name").notNull(),
  nameKey: text("name_key").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  card: text("card").notNull(),
  answers: text("answers").notNull(),
  filled: integer("filled").notNull().default(0),
  lines: integer("lines").notNull().default(0),
  version: integer("version").notNull().default(0),
  joinedAt: integer("joined_at").notNull(),
  finishedAt: integer("finished_at"),
}, (table) => [uniqueIndex("participant_event_name").on(table.eventId, table.nameKey)]);
export const finishes = sqliteTable("finishes", {
  sequence: integer("sequence").primaryKey({ autoIncrement: true }),
  participantId: text("participant_id").notNull().unique().references(() => participants.id),
});
export const presence = sqliteTable("presence", {
  participantId: text("participant_id").notNull().references(() => participants.id),
  clientId: text("client_id").notNull(),
  lastSeen: integer("last_seen").notNull(),
  sequence: integer("sequence").notNull(),
  connected: integer("connected").notNull(),
}, table => [primaryKey({ columns: [table.participantId, table.clientId] })]);
