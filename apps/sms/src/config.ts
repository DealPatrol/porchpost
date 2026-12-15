import { readFile } from "node:fs/promises";
import { isTrade, type Business } from "@porchpost/engine";

export interface BusinessAccount {
  business: Business;
  /** Owner phone numbers (E.164) allowed to approve posts. "*" allows any (dev only). */
  ownerPhones: string[];
  /** Buffer profile ids to post to. */
  profileIds?: string[];
}

/** Maps an incoming phone number to the business it posts for. */
export type BusinessResolver = (phone: string) => Promise<BusinessAccount | undefined>;

const list = (s: string | undefined) =>
  (s ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

/** Normalizes "+1 (512) 555-0100" -> "+15125550100" for comparison. */
export function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d]/g, "");
  return trimmed.startsWith("+") ? `+${digits}` : digits;
}

export function resolverFromAccounts(accounts: BusinessAccount[]): BusinessResolver {
  return async (phone) => {
    const p = normalizePhone(phone);
    return (
      accounts.find((a) => a.ownerPhones.some((o) => normalizePhone(o) === p)) ??
      accounts.find((a) => a.ownerPhones.includes("*"))
    );
  };
}

/**
 * Loads business accounts from the environment:
 *  - PORCHPOST_BUSINESSES_FILE: JSON array of BusinessAccount (multi-tenant), or
 *  - BUSINESS_NAME / BUSINESS_TRADE / BUSINESS_TOWN / BUSINESS_STATE / BUSINESS_SERVICES /
 *    BUSINESS_TONE / BUSINESS_PHONE + OWNER_PHONES + BUFFER_PROFILE_IDS (single business).
 */
export async function loadAccounts(env: Record<string, string | undefined>): Promise<BusinessAccount[]> {
  if (env.PORCHPOST_BUSINESSES_FILE) {
    const raw = JSON.parse(await readFile(env.PORCHPOST_BUSINESSES_FILE, "utf8")) as BusinessAccount[];
    if (!Array.isArray(raw)) throw new Error("PORCHPOST_BUSINESSES_FILE must contain a JSON array.");
    for (const a of raw) {
      if (!a.business || !isTrade(a.business.trade)) throw new Error(`Invalid business entry: ${JSON.stringify(a).slice(0, 200)}`);
      a.business.services ??= [];
      a.ownerPhones ??= [];
    }
    return raw;
  }
  if (!env.BUSINESS_NAME) return [];
  const trade = (env.BUSINESS_TRADE ?? "").toLowerCase();
  if (!isTrade(trade)) throw new Error("BUSINESS_TRADE must be one of lawn, hvac, roofing, cleaning.");
  if (!env.BUSINESS_TOWN || !env.BUSINESS_STATE) throw new Error("BUSINESS_TOWN and BUSINESS_STATE are required.");
  return [
    {
      business: {
        id: "default",
        name: env.BUSINESS_NAME,
        trade,
        town: env.BUSINESS_TOWN,
        state: env.BUSINESS_STATE,
        services: list(env.BUSINESS_SERVICES),
        tone: env.BUSINESS_TONE,
        phone: env.BUSINESS_PHONE,
      },
      ownerPhones: list(env.OWNER_PHONES),
      profileIds: list(env.BUFFER_PROFILE_IDS),
    },
  ];
}
