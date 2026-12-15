import { z } from "zod";
import { plans } from "./site";
import { platformIds } from "./consent";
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
  email: z
    .string()
    .trim()
    .max(254)
    .pipe(z.union([z.literal(""), z.email("Enter an email address")]))
    .optional(),
  tone: z.enum(tones),
  plan: z.enum(Object.keys(plans) as (keyof typeof plans)[]),
  platforms: z
    .array(z.enum(platformIds))
    .min(1, "Choose at least one platform")
    .max(platformIds.length)
    .refine((v) => new Set(v).size === v.length, "Duplicate platform"),
  // Platforms where the owner has no page yet and wants us to create it.
  platformsSetup: z.array(z.enum(platformIds)).max(platformIds.length).default([]),
  otherPlatform: z.string().trim().max(80).optional(),
  // Optional: SMS consent is never a condition of signing up.
  smsConsent: z.boolean().default(false),
}).refine((d) => d.platformsSetup.every((p) => d.platforms.includes(p)), {
  path: ["platformsSetup"],
  message: "Setup can only be requested for a selected platform",
});
export type Submission = z.infer<typeof schema>;
