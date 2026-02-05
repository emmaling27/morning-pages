const WORD_TARGET = 750;

export default function ProgressBar({
  wordCount,
  isComplete,
}: {
  wordCount: number;
  isComplete: boolean;
}) {
  const progress = Math.min(wordCount / WORD_TARGET, 1);
  const percentage = Math.round(progress * 100);

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-baseline text-sm">
        <span className={isComplete ? "text-sage-600 font-medium" : "text-warm-500"}>
          {wordCount} / {WORD_TARGET} words
        </span>
        {!isComplete && (
          <span className="text-warm-400 text-xs">{percentage}%</span>
        )}
        {isComplete && (
          <span className="text-sage-600 text-xs font-medium">Complete!</span>
        )}
      </div>
      <div className="h-2 bg-warm-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${
            isComplete
              ? "bg-sage-500"
              : progress > 0.66
                ? "bg-sage-400"
                : progress > 0.33
                  ? "bg-warm-400"
                  : "bg-warm-300"
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
