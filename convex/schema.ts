import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const schema = defineSchema({
  ...authTables,
  entries: defineTable({
    userId: v.id("users"),
    date: v.string(),
    content: v.optional(v.string()),
    wordCount: v.number(),
    isComplete: v.boolean(),
    isSubmitted: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user_date", ["userId", "date"])
    .index("by_user", ["userId"]),
});

export default schema;
