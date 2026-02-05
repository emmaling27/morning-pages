import { useConvexAuth } from "convex/react";
import { useState } from "react";
import SignIn from "./components/SignIn.tsx";
import WritingPage from "./components/WritingPage.tsx";
import Stats from "./components/Stats.tsx";
import Header from "./components/Header.tsx";

type View = "write" | "stats";

export default function App() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const [view, setView] = useState<View>("write");

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-warm-400 animate-pulse">Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <SignIn />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header currentView={view} onNavigate={setView} />
      <main className="flex-1">
        {view === "write" ? <WritingPage /> : <Stats />}
      </main>
    </div>
  );
}
