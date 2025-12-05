// app/api/subtitles/route.ts
import { NextResponse } from "next/server";
import { dbConnect } from "../../../lib/mongodb";
import Subtitle from "../../../models/Subtitle";

/**
 * POST /api/subtitles
 * body: { roomCode, from, text }
 */
export async function POST(req: Request) {
  try {
    const { roomCode, from, text } = await req.json();

    if (!roomCode || !from || !text) {
      return NextResponse.json(
        { message: "roomCode, from and text are required" },
        { status: 400 }
      );
    }

    await dbConnect();

    const sub = await Subtitle.create({ roomCode, from, text });

    return NextResponse.json(
      {
        message: "Subtitle stored",
        subtitle: {
          id: sub._id,
          roomCode: sub.roomCode,
          from: sub.from,
          text: sub.text,
          timestamp: sub.timestamp,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("SUBTITLE POST ERROR:", err);
    return NextResponse.json(
      { message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/subtitles?roomCode=123
 * returns subtitles for that room (sorted by time)
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const roomCode = searchParams.get("roomCode");

    if (!roomCode) {
      return NextResponse.json(
        { message: "roomCode query param is required" },
        { status: 400 }
      );
    }

    await dbConnect();

    const subs = await Subtitle.find({ roomCode })
      .sort({ timestamp: 1 })
      .lean();

    const mapped = subs.map((s: any) => ({
      id: s._id.toString(),
      roomCode: s.roomCode,
      from: s.from,
      text: s.text,
      timestamp: s.timestamp,
    }));

    return NextResponse.json({ subtitles: mapped }, { status: 200 });
  } catch (err: any) {
    console.error("SUBTITLE GET ERROR:", err);
    return NextResponse.json(
      { message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
