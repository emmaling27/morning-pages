import { useAuthActions } from "@convex-dev/auth/react";
import { useState } from "react";

export default function SignIn() {
  const { signIn } = useAuthActions();
  const [flow, setFlow] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signIn("password", { flow, email, password });
    } catch {
      setError(
        flow === "signIn"
          ? "Invalid email or password."
          : "Could not create account. Email may already be in use.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-serif text-center mb-2 text-warm-800">
          Morning Pages
        </h1>
        <p className="text-center text-warm-500 mb-8 text-sm">
          750 words of stream-of-consciousness writing, every morning.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm text-warm-600 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2 border border-warm-200 rounded-lg bg-white
                         text-warm-800 placeholder-warm-300
                         focus:outline-none focus:ring-2 focus:ring-sage-300 focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm text-warm-600 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-3 py-2 border border-warm-200 rounded-lg bg-white
                         text-warm-800 placeholder-warm-300
                         focus:outline-none focus:ring-2 focus:ring-sage-300 focus:border-transparent"
              placeholder="At least 8 characters"
            />
          </div>

          {error && (
            <p className="text-red-600 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-sage-500 text-white rounded-lg font-medium
                       hover:bg-sage-600 transition-colors disabled:opacity-50"
          >
            {loading ? "..." : flow === "signIn" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-warm-400 mt-6">
          {flow === "signIn" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            type="button"
            onClick={() => {
              setFlow(flow === "signIn" ? "signUp" : "signIn");
              setError("");
            }}
            className="text-sage-500 hover:text-sage-600 underline"
          >
            {flow === "signIn" ? "Sign up" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
