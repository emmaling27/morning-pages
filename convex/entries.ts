import { v } from "convex/values";
import { mutation, query } from "./_generated/server.js";
import { getAuthUserId } from "@convex-dev/auth/server";

const WORD_TARGET = 750;

function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed === "") return 0;
  return trimmed.split(/\s+/).length;
}

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const getToday = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const today = todayDateString();
    const entry = await ctx.db
      .query("entries")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .unique();

    if (entry === null) {
      return { content: "", wordCount: 0, isComplete: false, isSubmitted: false };
    }

    if (entry.isSubmitted) {
      return { wordCount: entry.wordCount, isComplete: true, isSubmitted: true };
    }

    return {
      content: entry.content ?? "",
      wordCount: entry.wordCount,
      isComplete: entry.isComplete,
      isSubmitted: false,
    };
  },
});

export const save = mutation({
  args: { content: v.string() },
  handler: async (ctx, { content }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Not authenticated");

    const today = todayDateString();
    const existing = await ctx.db
      .query("entries")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .unique();

    if (existing?.isSubmitted) {
      return { isComplete: true, isSubmitted: true, wordCount: existing.wordCount };
    }

    const wordCount = countWords(content);
    const isComplete = wordCount >= WORD_TARGET;
    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        content,
        wordCount,
        isComplete,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("entries", {
        userId,
        date: today,
        content,
        wordCount,
        isComplete,
        isSubmitted: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    return { isComplete, isSubmitted: false, wordCount };
  },
});

export const submit = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Not authenticated");

    const today = todayDateString();
    const entry = await ctx.db
      .query("entries")
      .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("date", today))
      .unique();

    if (!entry) throw new Error("No entry for today");
    if (!entry.isComplete) throw new Error("Entry not complete (need 750+ words)");
    if (entry.isSubmitted) return { isSubmitted: true, wordCount: entry.wordCount };

    await ctx.db.patch(entry._id, {
      content: undefined,
      isSubmitted: true,
      updatedAt: Date.now(),
    });

    return { isSubmitted: true, wordCount: entry.wordCount };
  },
});

export const cleanupStale = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return;

    const today = todayDateString();
    const entries = await ctx.db
      .query("entries")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    for (const entry of entries) {
      if (entry.date < today && entry.content !== undefined) {
        await ctx.db.patch(entry._id, {
          content: undefined,
          isSubmitted: true,
          updatedAt: Date.now(),
        });
      }
    }
  },
});

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;

    const entries = await ctx.db
      .query("entries")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const completedEntries = entries.filter((e) => e.isComplete);
    const totalWords = entries.reduce((sum, e) => sum + e.wordCount, 0);

    // Compute current streak: consecutive completed days walking back from today
    const completedDates = new Set(completedEntries.map((e) => e.date));
    let currentStreak = 0;
    const d = new Date();
    while (true) {
      const dateStr = d.toISOString().slice(0, 10);
      if (completedDates.has(dateStr)) {
        currentStreak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }

    // Compute longest streak
    const sortedDates = [...completedDates].sort();
    let longestStreak = 0;
    let streak = 0;
    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        streak = 1;
      } else {
        const prev = new Date(sortedDates[i - 1]);
        const curr = new Date(sortedDates[i]);
        const diffDays = (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24);
        streak = diffDays === 1 ? streak + 1 : 1;
      }
      longestStreak = Math.max(longestStreak, streak);
    }

    // Return per-entry data (no content)
    const days = entries.map((e) => ({
      date: e.date,
      wordCount: e.wordCount,
      isComplete: e.isComplete,
    }));

    return {
      currentStreak,
      longestStreak,
      totalCompleted: completedEntries.length,
      totalWords,
      days,
    };
  },
});
