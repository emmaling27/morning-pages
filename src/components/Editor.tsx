import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { countWords } from "../lib/utils.ts";
import ProgressBar from "./ProgressBar.tsx";

const WORD_TARGET = 750;

export default function Editor({
  initialContent,
  initialWordCount,
  onSubmit,
}: {
  initialContent: string;
  initialWordCount: number;
  onSubmit: (wordCount: number) => void;
}) {
  const [content, setContent] = useState(initialContent);
  const [wordCount, setWordCount] = useState(initialWordCount);
  const save = useMutation(api.entries.save);
  const submitMutation = useMutation(api.entries.submit);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hasInitialized = useRef(false);

  const isComplete = wordCount >= WORD_TARGET;

  // Sync initial content only on first mount
  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
      setContent(initialContent);
      setWordCount(initialWordCount);
    }
  }, [initialContent, initialWordCount]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = textarea.scrollHeight + "px";
    }
  }, [content]);

  // Focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const debouncedSave = useCallback(
    (text: string) => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(async () => {
        await save({ content: text });
      }, 1000);
    },
    [save],
  );

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const newContent = e.target.value;
    setContent(newContent);
    const newWordCount = countWords(newContent);
    setWordCount(newWordCount);
    debouncedSave(newContent);
  }

  async function handleSubmit() {
    // Flush any pending save first
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      await save({ content });
    }
    const result = await submitMutation();
    onSubmit(result.wordCount);
  }

  return (
    <div className="space-y-6">
      <ProgressBar wordCount={wordCount} isComplete={isComplete} />
      <textarea
        ref={textareaRef}
        value={content}
        onChange={handleChange}
        placeholder="Just start writing. Don't think, don't edit, just let the words flow..."
        className="w-full min-h-[60vh] p-0 text-lg leading-relaxed text-warm-800
                   placeholder-warm-300 bg-transparent border-none outline-none resize-none"
      />
      {isComplete && (
        <div className="text-center pt-4">
          <button
            onClick={handleSubmit}
            className="px-8 py-3 bg-warm-700 text-white font-serif text-lg rounded-md
                       hover:bg-warm-800 transition-colors"
          >
            Done
          </button>
          <p className="text-warm-400 text-sm mt-2">
            Your writing will be permanently deleted.
          </p>
        </div>
      )}
    </div>
  );
}
