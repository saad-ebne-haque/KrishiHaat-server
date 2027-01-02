export type AIMessageRole = "user" | "assistant";

export interface IAIMessage {
  role: AIMessageRole;
  content: string;
  createdAt: Date;
}

export interface IAIConversation {
  userId: string;
  title: string;
  messages: IAIMessage[];
}
