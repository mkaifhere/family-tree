import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const timestamps = {
  createdAt: text("created_at").notNull().default(sql`(current_timestamp)`),
  updatedAt: text("updated_at").notNull().default(sql`(current_timestamp)`),
};

// ---------- Users & Auth ----------
export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (t) => ({
  emailIdx: uniqueIndex("users_email_idx").on(t.email),
}));

export const verificationTokens = sqliteTable("verification_tokens", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull(),
  type: text("type", { enum: ["email_verify", "password_reset"] }).notNull(),
  expiresAt: text("expires_at").notNull(),
  ...timestamps,
}, (t) => ({
  tokenIdx: uniqueIndex("verification_tokens_token_idx").on(t.token),
}));

export const sessions = sqliteTable("sessions", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: text("expires_at").notNull(),
  ...timestamps,
});

// ---------- Families (tenants) ----------
export const families = sqliteTable("families", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  coverImageUrl: text("cover_image_url"),
  ownerId: text("owner_id").notNull().references(() => users.id),
  ...timestamps,
}, (t) => ({
  slugIdx: uniqueIndex("families_slug_idx").on(t.slug),
}));

export const familyMemberships = sqliteTable("family_memberships", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["owner", "admin", "editor", "member", "viewer"] }).notNull().default("member"),
  linkedMemberId: text("linked_member_id"), // links this user account to a familyMembers row (their own node)
  ...timestamps,
}, (t) => ({
  uniqUserFamily: uniqueIndex("family_memberships_user_family_idx").on(t.familyId, t.userId),
  familyIdx: index("family_memberships_family_idx").on(t.familyId),
}));

// ---------- Family Members (tree nodes) ----------
export const familyMembers = sqliteTable("family_members", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name"),
  gender: text("gender", { enum: ["male", "female", "other", "unknown"] }).notNull().default("unknown"),
  photoUrl: text("photo_url"),
  birthDate: text("birth_date"),
  deathDate: text("death_date"),
  isLiving: integer("is_living", { mode: "boolean" }).notNull().default(true),
  birthplace: text("birthplace"),
  occupation: text("occupation"),
  education: text("education"),
  email: text("email"),
  phone: text("phone"),
  bio: text("bio"),
  isArchived: integer("is_archived", { mode: "boolean" }).notNull().default(false),
  createdById: text("created_by_id").notNull().references(() => users.id),
  ...timestamps,
}, (t) => ({
  familyIdx: index("family_members_family_idx").on(t.familyId),
  nameIdx: index("family_members_name_idx").on(t.firstName, t.lastName),
}));

// ---------- Relationships ----------
// Parent-child and spouse relationships. Siblings are DERIVED (shared parent), never stored directly.
export const relationships = sqliteTable("relationships", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["parent_child", "spouse"] }).notNull(),
  // for parent_child: personAId = parent, personBId = child
  // for spouse: personAId/personBId unordered pair
  personAId: text("person_a_id").notNull().references(() => familyMembers.id, { onDelete: "cascade" }),
  personBId: text("person_b_id").notNull().references(() => familyMembers.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["current", "divorced", "widowed", "separated"] }), // spouse only
  startDate: text("start_date"), // marriage date, spouse only
  endDate: text("end_date"),
  ...timestamps,
}, (t) => ({
  familyIdx: index("relationships_family_idx").on(t.familyId),
  aIdx: index("relationships_a_idx").on(t.personAId),
  bIdx: index("relationships_b_idx").on(t.personBId),
  uniq: uniqueIndex("relationships_uniq_idx").on(t.familyId, t.type, t.personAId, t.personBId),
}));

// ---------- Albums & Media ----------
export const albums = sqliteTable("albums", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  coverMediaId: text("cover_media_id"),
  createdById: text("created_by_id").notNull().references(() => users.id),
  ...timestamps,
}, (t) => ({
  familyIdx: index("albums_family_idx").on(t.familyId),
}));

export const media = sqliteTable("media", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  albumId: text("album_id").references(() => albums.id, { onDelete: "set null" }),
  type: text("type", { enum: ["photo", "video", "document"] }).notNull(),
  url: text("url").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  fileName: text("file_name").notNull(),
  fileSizeBytes: integer("file_size_bytes").notNull(),
  mimeType: text("mime_type").notNull(),
  title: text("title"),
  description: text("description"),
  takenAt: text("taken_at"),
  location: text("location"),
  uploadedById: text("uploaded_by_id").notNull().references(() => users.id),
  ...timestamps,
}, (t) => ({
  familyIdx: index("media_family_idx").on(t.familyId),
  albumIdx: index("media_album_idx").on(t.albumId),
}));

export const mediaTags = sqliteTable("media_tags", { // media <-> family member association
  id: id(),
  mediaId: text("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
  memberId: text("member_id").notNull().references(() => familyMembers.id, { onDelete: "cascade" }),
}, (t) => ({
  uniq: uniqueIndex("media_tags_uniq_idx").on(t.mediaId, t.memberId),
}));

export const comments = sqliteTable("comments", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  mediaId: text("media_id").references(() => media.id, { onDelete: "cascade" }),
  eventId: text("event_id"),
  authorId: text("author_id").notNull().references(() => users.id),
  body: text("body").notNull(),
  ...timestamps,
}, (t) => ({
  mediaIdx: index("comments_media_idx").on(t.mediaId),
}));

// ---------- Events & Timeline ----------
export const events = sqliteTable("events", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["birth", "wedding", "anniversary", "death", "graduation", "gathering", "trip", "cultural", "custom"] }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  eventDate: text("event_date").notNull(),
  location: text("location"),
  createdById: text("created_by_id").notNull().references(() => users.id),
  ...timestamps,
}, (t) => ({
  familyIdx: index("events_family_idx").on(t.familyId),
  dateIdx: index("events_date_idx").on(t.eventDate),
}));

export const eventMembers = sqliteTable("event_members", {
  id: id(),
  eventId: text("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  memberId: text("member_id").notNull().references(() => familyMembers.id, { onDelete: "cascade" }),
}, (t) => ({
  uniq: uniqueIndex("event_members_uniq_idx").on(t.eventId, t.memberId),
}));

export const eventMedia = sqliteTable("event_media", {
  id: id(),
  eventId: text("event_id").notNull().references(() => events.id, { onDelete: "cascade" }),
  mediaId: text("media_id").notNull().references(() => media.id, { onDelete: "cascade" }),
}, (t) => ({
  uniq: uniqueIndex("event_media_uniq_idx").on(t.eventId, t.mediaId),
}));

// ---------- Invitations ----------
export const invitations = sqliteTable("invitations", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role", { enum: ["admin", "editor", "member", "viewer"] }).notNull().default("member"),
  token: text("token").notNull(),
  invitedById: text("invited_by_id").notNull().references(() => users.id),
  status: text("status", { enum: ["pending", "accepted", "revoked", "expired"] }).notNull().default("pending"),
  linkedMemberId: text("linked_member_id"),
  expiresAt: text("expires_at").notNull(),
  ...timestamps,
}, (t) => ({
  tokenIdx: uniqueIndex("invitations_token_idx").on(t.token),
  familyIdx: index("invitations_family_idx").on(t.familyId),
}));

// ---------- Notifications ----------
export const notifications = sqliteTable("notifications", {
  id: id(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  familyId: text("family_id").references(() => families.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  message: text("message").notNull(),
  link: text("link"),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  ...timestamps,
}, (t) => ({
  userIdx: index("notifications_user_idx").on(t.userId),
}));

// ---------- Audit Log ----------
export const auditLog = sqliteTable("audit_log", {
  id: id(),
  familyId: text("family_id").notNull().references(() => families.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id),
  action: text("action").notNull(), // e.g. "member.create", "member.delete"
  targetType: text("target_type").notNull(),
  targetId: text("target_id"),
  metadata: text("metadata"), // JSON string
  ...timestamps,
}, (t) => ({
  familyIdx: index("audit_log_family_idx").on(t.familyId),
}));
