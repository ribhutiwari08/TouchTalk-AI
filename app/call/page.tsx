"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Role = "normal" | "impaired";

interface Subtitle {
  id?: string;
  from: "normal" | "impaired";
  text: string;
  timestamp: string;
}

export default function CallPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [role, setRole] = useState<Role | null>(null);
  const [roomCode, setRoomCode] = useState<string | null>(null);

  const [subtitles, setSubtitles] = useState<Subtitle[]>([]);
  const [manualText, setManualText] = useState("");
  const [speechEnabled, setSpeechEnabled] = useState(false);
  const [loadingSubs, setLoadingSubs] = useState(true);

  const [currentSpeech, setCurrentSpeech] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const user = localStorage.getItem("ttai_user");
    const savedRole = localStorage.getItem("ttai_role") as Role | null;
    const savedRoom = localStorage.getItem("ttai_roomCode");

    if (!user) {
      router.push("/");
      return;
    }
    if (!savedRole || !savedRoom) {
      router.push("/role");
      return;
    }

    setRole(savedRole);
    setRoomCode(savedRoom);

    // Better camera quality + front camera
    navigator.mediaDevices
      .getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user",
        },
        audio: false,
      })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      })
      .catch((err) => console.error("Camera error:", err));
  }, [router]);

  // subtitles ko server se poll karo (multi-user sync)
  useEffect(() => {
    if (!roomCode) return;

    const fetchSubtitles = async () => {
      try {
        const res = await fetch(`/api/subtitles?roomCode=${roomCode}`);
        const data = await res.json();
        if (res.ok) {
          const mapped: Subtitle[] = (data.subtitles || []).map((s: any) => ({
            id: s.id,
            from: s.from,
            text: s.text,
            timestamp: new Date(s.timestamp).toLocaleTimeString(),
          }));
          setSubtitles(mapped);
        } else {
          console.error("Error fetching subtitles", data);
        }
      } catch (err) {
        console.error("Subtitle poll failed:", err);
      } finally {
        setLoadingSubs(false);
      }
    };

    fetchSubtitles();
    const interval = setInterval(fetchSubtitles, 1500);
    return () => clearInterval(interval);
  }, [roomCode]);

  const sendSubtitleToServer = async (text: string, from: "normal" | "impaired") => {
    if (!roomCode) return;
    try {
      await fetch("/api/subtitles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode, from, text }),
      });
    } catch (err) {
      console.error("Failed to send subtitle:", err);
    }
  };

  // NORMAL user → voice ko paragraph subtitle me convert karo
  const startSpeechRecognition = () => {
    if (speechEnabled) return;
    if (typeof window === "undefined") return;

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition not supported in this browser.");
      return;
    }

    // @ts-ignore
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let finalText = "";
      let interimText = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          finalText += res[0].transcript + " ";
        } else {
          interimText += res[0].transcript + " ";
        }
      }

      if (interimText) {
        setCurrentSpeech(interimText.trim());
      }

      if (finalText.trim().length > 0) {
        const paragraph = finalText.trim();
        setCurrentSpeech("");

        const newSub: Subtitle = {
          from: "normal",
          text: paragraph,
          timestamp: new Date().toLocaleTimeString(),
        };
        setSubtitles((prev) => [...prev, newSub]);
        sendSubtitleToServer(paragraph, "normal");
      }
    };

    recognition.onerror = (e: any) => {
      console.error("Speech error:", e);
      setSpeechEnabled(false);
      setCurrentSpeech("");
    };

    recognition.onend = () => {
      setSpeechEnabled(false);
      setCurrentSpeech("");
    };

    recognition.start();
    setSpeechEnabled(true);
  };

  // IMPAIRED user → abhi ke liye text input = AI gesture output
  const handleSendManual = () => {
    if (!manualText.trim()) return;

    const text = manualText.trim();
    setManualText("");

    const newSub: Subtitle = {
      from: "impaired",
      text,
      timestamp: new Date().toLocaleTimeString(),
    };
    setSubtitles((prev) => [...prev, newSub]);
    sendSubtitleToServer(text, "impaired");
  };

  const handleLeave = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((t) => t.stop());
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("ttai_role");
      localStorage.removeItem("ttai_roomCode");
    }
    router.push("/");
  };

  if (!role || !roomCode) return null;

  const normalSubs = subtitles.filter((s) => s.from === "normal");
  const impairedSubs = subtitles.filter((s) => s.from === "impaired");

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-6 py-4 border-b border-slate-800">
        <div>
          <h1 className="text-lg md:text-xl font-semibold">Touch Talk AI – Live Call</h1>
          <p className="text-[11px] md:text-xs text-slate-400">
            Role:{" "}
            <span className="font-mono">
              {role === "normal" ? "Normal Speaker" : "Speech / Hearing Impaired"}
            </span>{" "}
            · Room: <span className="font-mono">{roomCode}</span>
          </p>
        </div>
        <button
          onClick={handleLeave}
          className="px-3 md:px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-[11px] md:text-xs font-semibold"
        >
          Leave Call
        </button>
      </header>

      <section className="flex-1 flex flex-col gap-4 p-4 md:p-6">
        {/* Two tiles: responsive grid */}
        <div className="grid gap-4 md:grid-cols-2 flex-1">
          {/* LEFT: NORMAL SPEAKER */}
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-4 flex flex-col">
            <h2 className="text-sm font-semibold mb-2">Normal Speaker</h2>

            {/* Improved camera view */}
            <div className="relative mb-3 rounded-2xl overflow-hidden bg-slate-900">
              <div className="aspect-[4/3] w-full">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover transform scale-x-[-1]"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/80 to-transparent" />
            </div>

            {role === "normal" ? (
              <div className="mb-3 space-y-2">
                <p className="text-xs text-slate-300">
                  Speak normally. When you pause, Touch Talk AI converts your full sentence into
                  a subtitle paragraph.
                </p>
                <button
                  onClick={startSpeechRecognition}
                  disabled={speechEnabled}
                  className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-[11px] md:text-xs font-semibold disabled:opacity-60"
                >
                  {speechEnabled ? "Listening..." : "Start Voice-to-Text"}
                </button>
                {currentSpeech && (
                  <p className="text-[11px] text-slate-400 mt-1">
                    Speaking... <span className="italic">{currentSpeech}</span>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 mb-3">
                This tile shows the normal speaker&apos;s camera and subtitles. On their device
                (role = Normal Speaker), this video is their local feed.
              </p>
            )}

            <h3 className="text-xs font-semibold mb-1">Subtitles from Normal Speaker</h3>
            <div className="flex-1 bg-slate-950/60 rounded-lg p-2 overflow-y-auto text-xs space-y-2">
              {loadingSubs && normalSubs.length === 0 && (
                <p className="text-slate-500 text-center mt-4 text-[11px]">
                  Loading subtitles...
                </p>
              )}

              {!loadingSubs && normalSubs.length === 0 && (
                <p className="text-slate-500 text-center mt-4 text-[11px]">
                  No speech yet from the normal speaker.
                </p>
              )}

              {normalSubs.map((s, idx) => (
                <div
                  key={s.id ?? idx}
                  className="px-3 py-2 rounded-lg border border-emerald-500/60 bg-emerald-500/10"
                >
                  <div className="flex justify-between gap-2 mb-1">
                    <span className="font-semibold text-[11px]">Normal Speaker</span>
                    <span className="text-[9px] text-slate-400 whitespace-nowrap">
                      {s.timestamp}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug">{s.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: SIGN / MUTE USER */}
          <div className="bg-slate-900/80 rounded-2xl border border-slate-800 p-4 flex flex-col">
            <h2 className="text-sm font-semibold mb-2">Sign / Mute User</h2>

            <div className="relative rounded-2xl overflow-hidden bg-slate-950 mb-3 h-40 md:h-56 border border-dashed border-slate-700 flex items-center justify-center px-4">
              <p className="text-[11px] text-slate-400 text-center">
                Remote user&apos;s video will appear here in a full WebRTC version. In this
                prototype, we focus on AI subtitles shared between both users.
              </p>
            </div>

            {role === "impaired" ? (
              <div className="mb-3 space-y-2">
                <p className="text-xs text-slate-300">
                  Prototype: type what your hand gestures mean. In the full AI version, a gesture
                  recognition model will fill this automatically.
                </p>
                <div className="flex gap-2">
                  <input
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                    placeholder="Describe your sign / message..."
                    className="flex-1 rounded-lg px-3 py-2 bg-slate-800 border border-slate-700 outline-none text-xs"
                  />
                  <button
                    onClick={handleSendManual}
                    className="px-3 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-[11px] md:text-xs font-semibold"
                  >
                    Send
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 mb-3">
                This side shows subtitles generated from the sign / mute user&apos;s gestures.
                On their device (role = Impaired), they control this section.
              </p>
            )}

            <h3 className="text-xs font-semibold mb-1">Subtitles from Sign User</h3>
            <div className="flex-1 bg-slate-950/60 rounded-lg p-2 overflow-y-auto text-xs space-y-2">
              {loadingSubs && impairedSubs.length === 0 && (
                <p className="text-slate-500 text-center mt-4 text-[11px]">
                  Loading subtitles...
                </p>
              )}

              {!loadingSubs && impairedSubs.length === 0 && (
                <p className="text-slate-500 text-center mt-4 text-[11px]">
                  No messages yet from the sign user.
                </p>
              )}

              {impairedSubs.map((s, idx) => (
                <div
                  key={s.id ?? idx}
                  className="px-3 py-2 rounded-lg border border-sky-500/60 bg-sky-500/10"
                >
                  <div className="flex justify-between gap-2 mb-1">
                    <span className="font-semibold text-[11px]">Sign User</span>
                    <span className="text-[9px] text-slate-400 whitespace-nowrap">
                      {s.timestamp}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-2 text-[11px] text-slate-400">
          Currently, both users share subtitles in real time using a common room code. A future
          upgrade adds full WebRTC video for both tiles and real sign-language recognition using a
          deep learning model running in the browser.
        </div>
      </section>
    </main>
  );
}
