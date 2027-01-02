import { model, Schema } from "mongoose";
import { IAIConversation, IAIMessage } from "./ai.interface.js";

const messageSchema = new Schema<IAIMessage>(
  {
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const conversationSchema = new Schema<IAIConversation>(
  {
    userId: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 80 },
    messages: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, updatedAt: -1 });

const AIConversation = model<IAIConversation>(
  "AIConversation",
  conversationSchema
);

export default AIConversation;
