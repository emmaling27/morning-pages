import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api.js";

function CalendarGrid({ days }: { days: { date: string; wordCount: number; isComplete: boolean }[] }) {
  // Build a 60-day grid ending today
  const cells: { date: string; isComplete: boolean; wordCount: number; hasEntry: boolean }[] = [];
  const today = new Date();
  const completionMap = new Map(days.map((d) => [d.date, d]));

  for (let i = 59; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const entry = completionMap.get(dateStr);
    cells.push({
      date: dateStr,
      isComplete: entry?.isComplete ?? false,
      wordCount: entry?.wordCount ?? 0,
      hasEntry: !!entry,
    });
  }

  return (
    <div>
      <h3 className="text-sm font-medium text-warm-600 mb-3">Last 60 Days</h3>
      <div className="grid grid-cols-10 gap-1.5">
        {cells.map((cell) => (
          <div
            key={cell.date}
            title={`${cell.date}${cell.hasEntry ? ` — ${cell.wordCount} words` : ""}`}
            className={`aspect-square rounded-sm transition-colors ${
              cell.isComplete
                ? "bg-sage-400"
                : cell.hasEntry
                  ? "bg-warm-300"
                  : "bg-warm-100"
            }`}
          />
        ))}
      </div>
      <div className="flex items-center gap-4 mt-3 text-xs text-warm-400">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-sage-400" />
          <span>Complete</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-warm-300" />
          <span>Started</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-sm bg-warm-100" />
          <span>No entry</span>
        </div>
      </div>
    </div>
  );
}

export default function Stats() {
  const stats = useQuery(api.entries.getStats);

  if (stats === undefined) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <p className="text-warm-300 animate-pulse text-center">Loading...</p>
      </div>
    );
  }

  if (stats === null) {
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-8">
      <h2 className="text-2xl font-serif text-warm-800">Your Progress</h2>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Current Streak" value={`${stats.currentStreak}`} unit="days" />
        <StatCard label="Longest Streak" value={`${stats.longestStreak}`} unit="days" />
        <StatCard label="Entries" value={`${stats.totalCompleted}`} unit="completed" />
        <StatCard label="Total Words" value={stats.totalWords.toLocaleString()} />
      </div>

      <CalendarGrid days={stats.days} />
    </div>
  );
}

function StatCard({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div className="bg-white rounded-xl p-4 border border-warm-100">
      <p className="text-xs text-warm-400 mb-1">{label}</p>
      <p className="text-2xl font-serif text-warm-800">{value}</p>
      {unit && <p className="text-xs text-warm-400">{unit}</p>}
    </div>
  );
}
