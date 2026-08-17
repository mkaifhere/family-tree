import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(2, "Name is too short").max(100),
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const createFamilySchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
});

export const memberSchema = z.object({
  familyId: z.string().min(1),
  firstName: z.string().min(1).max(100),
  lastName: z.string().max(100).optional(),
  gender: z.enum(["male", "female", "other", "unknown"]).default("unknown"),
  birthDate: z.string().optional(),
  deathDate: z.string().optional(),
  isLiving: z.boolean().default(true),
  birthplace: z.string().max(200).optional(),
  occupation: z.string().max(200).optional(),
  education: z.string().max(200).optional(),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(50).optional(),
  bio: z.string().max(5000).optional(),
});

export const relationshipSchema = z.object({
  familyId: z.string().min(1),
  type: z.enum(["parent_child", "spouse"]),
  personAId: z.string().min(1),
  personBId: z.string().min(1),
  status: z.enum(["current", "divorced", "widowed", "separated"]).optional(),
  startDate: z.string().optional(),
});

export const eventSchema = z.object({
  familyId: z.string().min(1),
  type: z.enum(["birth", "wedding", "anniversary", "death", "graduation", "gathering", "trip", "cultural", "custom"]),
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  eventDate: z.string().min(1),
  location: z.string().max(200).optional(),
  memberIds: z.array(z.string()).optional(),
});

export const inviteSchema = z.object({
  familyId: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "editor", "member", "viewer"]),
});
