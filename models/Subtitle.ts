// models/Subtitle.ts
import mongoose, { Schema, models, model } from "mongoose";

const SubtitleSchema = new Schema(
  {
    roomCode: { type: String, required: true },
    from: { type: String, enum: ["normal", "impaired"], required: true },
    text: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

const Subtitle = models.Subtitle || model("Subtitle", SubtitleSchema);
export default Subtitle;
