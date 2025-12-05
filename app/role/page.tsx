"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Role = "normal" | "impaired";

export default function RolePage() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [roomCode, setRoomCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const user = localStorage.getItem("ttai_user");
    if (!user) router.push("/");
  }, [router]);

  const generateRoomCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit
    setRoomCode(code);
  };

  const handleContinue = () => {
    setError(null);
    if (!role) {
      setError("Please select your role.");
      return;
    }
    if (!roomCode.trim()) {
      setError("Please enter or generate a room code.");
      return;
    }

    if (typeof window !== "undefined") {
      localStorage.setItem("ttai_role", role);
      localStorage.setItem("ttai_roomCode", roomCode.trim());
    }
    router.push("/call");
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
      <div className="max-w-lg w-full bg-slate-900/80 border border-slate-700 rounded-2xl p-8">
        <h2 className="text-2xl font-bold mb-4 text-center">Choose Role & Room</h2>
        <p className="text-slate-300 text-sm mb-6 text-center">
          Share the same room code with your partner so both of you join the same Touch Talk AI call.
        </p>

        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => setRole("normal")}
            className={`p-4 rounded-xl border text-left text-sm ${
              role === "normal" ? "border-indigo-500 bg-indigo-500/10" : "border-slate-700 bg-slate-900"
            }`}
          >
            <h3 className="font-semibold mb-1">Normal Speaker</h3>
            <p className="text-slate-300 text-xs">
              I speak using my voice. AI converts it to subtitles.
            </p>
          </button>

          <button
            onClick={() => setRole("impaired")}
            className={`p-4 rounded-xl border text-left text-sm ${
              role === "impaired" ? "border-indigo-500 bg-indigo-500/10" : "border-slate-700 bg-slate-900"
            }`}
          >
            <h3 className="font-semibold mb-1">Speech / Hearing Impaired</h3>
            <p className="text-slate-300 text-xs">
              I communicate via sign / gestures. AI generates subtitles for me.
            </p>
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-sm mb-1">Room Code</label>
          <div className="flex gap-2">
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="Enter or generate a room code"
              className="flex-1 rounded-lg px-3 py-2 bg-slate-800 border border-slate-700 outline-none text-sm"
            />
            <button
              type="button"
              onClick={generateRoomCode}
              className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold"
            >
              Generate
            </button>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Share this code with the other user. Both users with same code join the same call.
          </p>
        </div>

        {error && <p className="text-red-400 text-sm mb-2">{error}</p>}

        <button
          onClick={handleContinue}
          className="w-full py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold"
        >
          Join Video Call
        </button>
      </div>
    </main>
  );
}
