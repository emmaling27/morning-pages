import { useAuthActions } from "@convex-dev/auth/react";

type View = "write" | "stats";

export default function Header({
  currentView,
  onNavigate,
}: {
  currentView: View;
  onNavigate: (view: View) => void;
}) {
  const { signOut } = useAuthActions();

  return (
    <header className="border-b border-warm-100 bg-warm-50/80 backdrop-blur-sm sticky top-0 z-10">
      <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
        <h1 className="font-serif text-lg text-warm-700">Morning Pages</h1>

        <nav className="flex items-center gap-1">
          <button
            onClick={() => onNavigate("write")}
            className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
              currentView === "write"
                ? "bg-warm-100 text-warm-800"
                : "text-warm-400 hover:text-warm-600"
            }`}
          >
            Write
          </button>
          <button
            onClick={() => onNavigate("stats")}
            className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
              currentView === "stats"
                ? "bg-warm-100 text-warm-800"
                : "text-warm-400 hover:text-warm-600"
            }`}
          >
            Stats
          </button>
          <div className="w-px h-5 bg-warm-200 mx-2" />
          <button
            onClick={() => signOut()}
            className="px-3 py-1.5 rounded-md text-sm text-warm-400 hover:text-warm-600 transition-colors"
          >
            Sign Out
          </button>
        </nav>
      </div>
    </header>
  );
}
