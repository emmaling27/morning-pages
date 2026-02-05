import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { countWords } from "../lib/utils.ts";
import ProgressBar from "./ProgressBar.tsx";

export default function Editor({
  initialContent,
  initialWordCount,
  onComplete,
}: {
  initialContent: string;
  initialWordCount: number;
  onComplete: (wordCount: number) => void;
}) {
  const [content, setContent] = useState(initialContent);
  const [wordCount, setWordCount] = useState(initialWordCount);
  const save = useMutation(api.entries.save);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hasInitialized = useRef(false);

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
        const result = await save({ content: text });
        if (result.isComplete) {
          onComplete(result.wordCount);
        }
      }, 1000);
    },
    [save, onComplete],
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

  return (
    <div className="space-y-6">
      <ProgressBar wordCount={wordCount} isComplete={false} />
      <textarea
        ref={textareaRef}
        value={content}
        onChange={handleChange}
        placeholder="Just start writing. Don't think, don't edit, just let the words flow..."
        className="w-full min-h-[60vh] p-0 text-lg leading-relaxed text-warm-800
                   placeholder-warm-300 bg-transparent border-none outline-none resize-none"
      />
    </div>
  );
}
