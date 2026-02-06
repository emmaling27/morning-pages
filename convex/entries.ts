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

function yesterdayDateString(today: string): string {
  const d = new Date(today + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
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

    const oldWordCount = existing?.wordCount ?? 0;
    const wasComplete = existing?.isComplete ?? false;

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

    // Maintain userStats
    const statsDoc = await ctx.db
      .query("userStats")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    const wordDelta = wordCount - oldWordCount;

    if (statsDoc) {
      const updates: {
        totalWords: number;
        totalCompleted?: number;
        currentStreak?: number;
        longestStreak?: number;
        lastCompletedDate?: string;
      } = {
        totalWords: statsDoc.totalWords + wordDelta,
      };

      if (!wasComplete && isComplete) {
        updates.totalCompleted = statsDoc.totalCompleted + 1;

        const yesterday = yesterdayDateString(today);
        if (statsDoc.lastCompletedDate === today) {
          // Already counted today, no streak change
        } else if (statsDoc.lastCompletedDate === yesterday) {
          updates.currentStreak = statsDoc.currentStreak + 1;
        } else {
          updates.currentStreak = 1;
        }

        const newStreak = updates.currentStreak ?? statsDoc.currentStreak;
        updates.longestStreak = Math.max(statsDoc.longestStreak, newStreak);
        updates.lastCompletedDate = today;
      }

      await ctx.db.patch(statsDoc._id, updates);
    } else {
      // First save ever — create stats doc
      const currentStreak = isComplete ? 1 : 0;
      await ctx.db.insert("userStats", {
        userId,
        totalWords: wordCount,
        totalCompleted: isComplete ? 1 : 0,
        currentStreak,
        longestStreak: currentStreak,
        lastCompletedDate: isComplete ? today : undefined,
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
      .withIndex("by_user_date", (q) => q.eq("userId", userId).lt("date", today))
      .collect();

    for (const entry of entries) {
      if (entry.content !== undefined) {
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

    const today = todayDateString();

    // Read pre-computed stats (1 read)
    const statsDoc = await ctx.db
      .query("userStats")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();

    let currentStreak = 0;
    let longestStreak = 0;
    let totalCompleted = 0;
    let totalWords = 0;

    if (statsDoc) {
      longestStreak = statsDoc.longestStreak;
      totalCompleted = statsDoc.totalCompleted;
      totalWords = statsDoc.totalWords;

      // Adjust currentStreak for display
      const yesterday = yesterdayDateString(today);
      if (
        statsDoc.lastCompletedDate === today ||
        statsDoc.lastCompletedDate === yesterday
      ) {
        currentStreak = statsDoc.currentStreak;
      } else {
        currentStreak = 0;
      }
    }

    // Fetch last 60 days for calendar (~60 reads)
    const now = new Date();
    now.setUTCDate(now.getUTCDate() - 60);
    const sixtyDaysAgo = now.toISOString().slice(0, 10);

    const recentEntries = await ctx.db
      .query("entries")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", userId).gte("date", sixtyDaysAgo),
      )
      .collect();

    const days = recentEntries.map((e) => ({
      date: e.date,
      wordCount: e.wordCount,
      isComplete: e.isComplete,
    }));

    return {
      currentStreak,
      longestStreak,
      totalCompleted,
      totalWords,
      days,
    };
  },
});
