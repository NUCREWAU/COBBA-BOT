import { z } from "zod";

export const waitlistSchema = z.object({
  email: z.string().trim().email().max(200),
  fullName: z.string().trim().max(120).optional().or(z.literal("")),
  company: z.string().trim().max(160).optional().or(z.literal("")),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;
