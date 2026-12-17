import { z } from "zod";

export const leadSchema = z
  .object({
    kind: z.enum(["trial", "demo"]),
    fullName: z.string().trim().min(1, "Add your name").max(120),
    email: z.string().trim().email("Use a work email").max(200),
    company: z.string().trim().min(1, "Add your company").max(160),
    phone: z.string().trim().max(40).optional().or(z.literal("")),
    mobes: z.number().int().min(0).max(10000).nullable().optional(),
    plan: z.enum(["bronze", "silver", "gold"]).nullable().optional(),
    note: z.string().trim().max(2000).optional().or(z.literal("")),
  })
  .superRefine((value, ctx) => {
    if (value.kind === "trial" && !value.plan) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Choose a plan", path: ["plan"] });
    }
  });

export type LeadInput = z.infer<typeof leadSchema>;
