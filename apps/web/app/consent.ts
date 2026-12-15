// Shared by the onboarding form and API. The server stores its own copy of this
// wording with each consent; it never trusts wording or timestamps from the client.
export const SMS_CONSENT_TEXT =
  "I agree to receive text messages from PorchPost by Front Porch Growth at the mobile number provided, including draft social media posts to review and approve and related account messages. Message frequency varies. Message and data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase. See our Privacy Policy and Terms of Service.";

export const PRICE_PER_PLATFORM = 89;

export const platforms = {
  facebook: "Facebook",
  instagram: "Instagram",
  google: "Google Business Profile",
  nextdoor: "Nextdoor",
  tiktok: "TikTok",
  other: "Other",
} as const;
export type Platform = keyof typeof platforms;
export const platformIds = Object.keys(platforms) as Platform[];
