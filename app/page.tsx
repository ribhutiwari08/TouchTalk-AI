"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/signup";
      const body: any = {
        email: form.email,
        password: form.password,
      };
      if (!isLogin) body.name = form.name;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Something went wrong");
        setLoading(false);
        return;
      }

      // Simple localStorage "session"
      if (typeof window !== "undefined") {
        localStorage.setItem("ttai_user", JSON.stringify(data.user));
      }
      router.push("/role");
    } catch (err) {
      console.error(err);
      setError("Network error");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
      <div className="w-full max-w-md bg-slate-900/80 border border-slate-700 rounded-2xl p-8 shadow-lg">
        <h1 className="text-3xl font-bold mb-2 text-center">Touch Talk AI</h1>
        <p className="text-slate-300 text-center mb-6 text-sm">
          AI-powered bridge between spoken language and sign communication.
        </p>

        <div className="flex mb-6">
          <button
            className={`flex-1 py-2 rounded-l-xl text-sm font-semibold ${
              isLogin ? "bg-indigo-500" : "bg-slate-800"
            }`}
            onClick={() => setIsLogin(true)}
          >
            Login
          </button>
          <button
            className={`flex-1 py-2 rounded-r-xl text-sm font-semibold ${
              !isLogin ? "bg-indigo-500" : "bg-slate-800"
            }`}
            onClick={() => setIsLogin(false)}
          >
            Signup
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {!isLogin && (
            <div>
              <label className="block text-sm mb-1">Name</label>
              <input
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                className="w-full rounded-lg px-3 py-2 bg-slate-800 border border-slate-700 outline-none text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              className="w-full rounded-lg px-3 py-2 bg-slate-800 border border-slate-700 outline-none text-sm"
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Password</label>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-lg px-3 py-2 bg-slate-800 border border-slate-700 outline-none text-sm"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Processing..." : isLogin ? "Login" : "Create Account"}
          </button>
        </form>
      </div>
    </main>
  );
}
