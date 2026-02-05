import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api.js";
import { useState } from "react";
import Editor from "./Editor.tsx";
import ProgressBar from "./ProgressBar.tsx";

export default function WritingPage() {
  const today = useQuery(api.entries.getToday);
  const [completedWordCount, setCompletedWordCount] = useState<number | null>(null);

  if (today === undefined || today === null) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <p className="text-warm-300 animate-pulse text-center">Loading...</p>
      </div>
    );
  }

  const isComplete = completedWordCount !== null || today.isComplete;
  const finalWordCount = completedWordCount ?? (today.isComplete ? today.wordCount : 0);

  if (isComplete) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="space-y-6">
          <div className="text-5xl">&#10003;</div>
          <h2 className="text-2xl font-serif text-warm-800">
            Done for today
          </h2>
          <p className="text-warm-500">
            You wrote <strong className="text-warm-700">{finalWordCount} words</strong> today.
            Your writing has been permanently deleted — it served its purpose.
          </p>
          <ProgressBar wordCount={finalWordCount} isComplete={true} />
          <p className="text-warm-400 text-sm mt-8">
            Come back tomorrow morning for another session.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Editor
        initialContent={"content" in today ? (today.content ?? "") : ""}
        initialWordCount={today.wordCount ?? 0}
        onComplete={(wc) => setCompletedWordCount(wc)}
      />
    </div>
  );
}
