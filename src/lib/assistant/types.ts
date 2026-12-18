export type AssistantCard = {
  kind: "result" | "draft" | "confirm";
  title: string;
  lines: { label: string; state?: string }[];
  draftId?: string;
  to?: string;
  body?: string;
  channel?: "sms" | "email" | "pack" | "bulk";
  count?: number;
};

export type AssistantReply = {
  body: string;
  cards: AssistantCard[];
};
