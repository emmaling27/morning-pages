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
      return { content: "", wordCount: 0, isComplete: false };
    }

    if (entry.isComplete) {
      return { wordCount: entry.wordCount, isComplete: true };
    }

    return {
      content: entry.content ?? "",
      wordCount: entry.wordCount,
      isComplete: false,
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

    if (existing?.isComplete) {
      return { isComplete: true, wordCount: existing.wordCount };
    }

    const wordCount = countWords(content);
    const isComplete = wordCount >= WORD_TARGET;
    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        content: isComplete ? undefined : content,
        wordCount,
        isComplete,
        updatedAt: now,
      });
    } else {
      await ctx.db.insert("entries", {
        userId,
        date: today,
        content: isComplete ? undefined : content,
        wordCount,
        isComplete,
        createdAt: now,
        updatedAt: now,
      });
    }

    return { isComplete, wordCount };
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
