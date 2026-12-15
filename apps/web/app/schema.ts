import { z } from "zod";
import { plans } from "./site";
export const trades = ["Lawn care", "HVAC", "Roofing", "Cleaning"] as const;
export const tones = ["Friendly", "Professional", "Casual"] as const;
const name = z.string().trim().min(1, "Required").max(120);
const link = z
  .string()
  .trim()
  .max(2048)
  .pipe(z.union([z.literal(""), z.url({ protocol: /^https?$/ })]))
  .optional();
export const schema = z.strictObject({
  businessName: name,
  ownerName: name,
  mobile: z
    .string()
    .trim()
    .max(32)
    .regex(/^\+?[\d ().-]+$/, "Enter a phone number")
    .refine(
      (v) => /^\d{10,15}$/.test(v.replace(/\D/g, "")),
      "Use 10–15 digits",
    ),
  trade: z.enum(trades),
  town: name,
  state: name,
  services: z
    .string()
    .trim()
    .max(1000)
    .regex(/[^,\s]/, "List at least one service"),
  googleUrl: link,
  facebookUrl: link,
  tone: z.enum(tones),
  plan: z.enum(Object.keys(plans) as (keyof typeof plans)[]),
});
