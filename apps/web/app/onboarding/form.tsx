"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { plans } from "../site";
import { schema, trades, tones } from "../schema";
import {
  PRICE_PER_PLATFORM,
  SMS_CONSENT_TEXT,
  platformIds,
  platforms,
  type Platform,
} from "../consent";
const fields = [
  ["businessName", "Business name"],
  ["ownerName", "Owner name"],
  ["mobile", "Mobile phone"],
  ["email", "Email (optional)"],
  ["trade", "Trade", trades],
  ["town", "Town"],
  ["state", "State"],
  ["services", "Services"],
  ["googleUrl", "Google Business Profile URL (optional)"],
  ["facebookUrl", "Facebook page URL (optional)"],
  ["tone", "Preferred tone", tones],
  ["plan", "Plan", Object.keys(plans)],
] as const;
const optional = (key: string) => key.endsWith("Url") || key === "email";
// The consent wording with its two policy references turned into links.
const [consentLead, consentRest] = SMS_CONSENT_TEXT.split("Privacy Policy");
const [consentMid, consentEnd] = consentRest.split("Terms of Service");
const policyLink = (href: string, label: string) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="underline underline-offset-2"
  >
    {label}
  </a>
);
export default function Form({
  plan,
  paid = false,
  trade,
}: {
  plan: string;
  paid?: boolean;
  trade?: string;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>(
    {},
  );
  const [busy, setBusy] = useState(false);
  // Facebook is the base platform and starts selected.
  const [selected, setSelected] = useState<Platform[]>(["facebook"]);
  const [setup, setSetup] = useState<Platform[]>([]);
  const toggle = (list: Platform[], p: Platform, on: boolean) =>
    on
      ? platformIds.filter((x) => x === p || list.includes(x))
      : list.filter((x) => x !== p);
  return (
    <form
      className="card grid sm:grid-cols-2 gap-5"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const text = (k: string) => String(form.get(k) ?? "");
        const result = schema.safeParse({
          ...Object.fromEntries(fields.map(([k]) => [k, text(k)])),
          platforms: selected,
          platformsSetup: setup.filter((p) => selected.includes(p)),
          otherPlatform: selected.includes("other")
            ? text("otherPlatform")
            : undefined,
          smsConsent: form.get("smsConsent") === "on",
        });
        if (!result.success)
          return setErrors(result.error.flatten().fieldErrors);
        setBusy(true);
        setErrors({});
        try {
          const res = await fetch(
            paid ? "/api/onboarding?paid=1" : "/api/onboarding",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(result.data),
            },
          );
          if (!res.ok) throw Error();
          router.push(
            paid
              ? "/onboarding/thanks?paid=1"
              : `/onboarding/thanks?plan=${encodeURIComponent(result.data.plan)}`,
          );
        } catch {
          setBusy(false);
          setErrors({ form: ["Unable to submit. Please try again."] });
        }
      }}
    >
      {fields.map(([key, label, options]) => {
        const props = {
          name: key,
          required: !optional(key),
          "aria-invalid": !!errors[key],
        };
        return (
          <label
            key={key}
            className={
              "text-sm font-bold " + (key === "services" ? "sm:col-span-2" : "")
            }
          >
            {label}
            {options ? (
              <select
                {...props}
                key={
                  key === "plan" ? plan : key === "trade" ? (trade ?? key) : key
                }
                defaultValue={
                  key === "plan" ? plan : key === "trade" ? (trade ?? "") : ""
                }
              >
                <option disabled value="">
                  Choose…
                </option>
                {options.map((value) => (
                  <option key={value} value={value}>
                    {key === "plan"
                      ? plans[value as keyof typeof plans]
                      : value}
                  </option>
                ))}
              </select>
            ) : key === "services" ? (
              <textarea {...props} placeholder="Mowing, edging, leaf removal" />
            ) : (
              <input
                {...props}
                type={
                  key === "mobile"
                    ? "tel"
                    : key === "email"
                      ? "email"
                      : key.endsWith("Url")
                        ? "url"
                        : "text"
                }
              />
            )}
            {errors[key] && (
              <span role="alert" className="text-red-700">
                {errors[key]?.[0]}
              </span>
            )}
          </label>
        );
      })}

      <fieldset
        className="sm:col-span-2 border border-slate-300 rounded-2xl p-4"
        aria-invalid={!!errors.platforms}
      >
        <legend className="text-sm font-bold px-1">
          Platforms (${PRICE_PER_PLATFORM}/month each)
        </legend>
        <p className="text-sm mb-3">
          Facebook is the base platform. Add any others. No page yet? We’ll set
          it up with the right local keywords, categories and bio.
        </p>
        <ul className="grid gap-3">
          {platformIds.map((p) => {
            const on = selected.includes(p);
            return (
              <li key={p} className="text-sm">
                <label className="flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    className="mt-0"
                    checked={on}
                    onChange={(e) =>
                      setSelected(toggle(selected, p, e.target.checked))
                    }
                  />
                  {platforms[p]}
                </label>
                {on && (
                  <div className="ml-6 mt-1 grid gap-2">
                    {p === "other" && (
                      <label className="font-bold">
                        Which platform?
                        <input
                          name="otherPlatform"
                          type="text"
                          maxLength={80}
                        />
                      </label>
                    )}
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="mt-0"
                        checked={setup.includes(p)}
                        onChange={(e) =>
                          setSetup(toggle(setup, p, e.target.checked))
                        }
                      />
                      I don’t have this page yet — set it up for me
                    </label>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 font-bold text-slate-900" aria-live="polite">
          {selected.length} platform{selected.length === 1 ? "" : "s"} selected
          · ${selected.length * PRICE_PER_PLATFORM}/month
        </p>
        {(errors.platforms || errors.platformsSetup) && (
          <span role="alert" className="text-sm text-red-700">
            {(errors.platforms ?? errors.platformsSetup)?.[0]}
          </span>
        )}
      </fieldset>

      <div className="sm:col-span-2 flex items-start gap-3 text-sm">
        <input
          id="smsConsent"
          name="smsConsent"
          type="checkbox"
          className="mt-1 shrink-0"
          defaultChecked={false}
          aria-describedby="smsConsentHelp"
        />
        <label htmlFor="smsConsent" className="text-slate-700">
          {consentLead}
          {policyLink("/privacy", "Privacy Policy")}
          {consentMid}
          {policyLink("/terms", "Terms of Service")}
          {consentEnd}
        </label>
      </div>
      <p id="smsConsentHelp" className="sm:col-span-2 text-xs -mt-3">
        Optional. You can submit this form without agreeing to texts.
      </p>

      {errors.form && <p role="alert">{errors.form}</p>}
      <button disabled={busy} className="btn sm:col-span-2">
        {busy ? "Submitting…" : "Submit details"}
      </button>
    </form>
  );
}
