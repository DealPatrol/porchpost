"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { plans } from "../site";
import { schema, trades, tones } from "../schema";
const fields = [
  ["businessName", "Business name"],
  ["ownerName", "Owner name"],
  ["mobile", "Mobile phone"],
  ["trade", "Trade", trades],
  ["town", "Town"],
  ["state", "State"],
  ["services", "Services"],
  ["googleUrl", "Google Business Profile URL (optional)"],
  ["facebookUrl", "Facebook page URL (optional)"],
  ["tone", "Preferred tone", tones],
  ["plan", "Plan", Object.keys(plans)],
] as const;
export default function Form({
  plan,
  paid = false,
}: {
  plan: string;
  paid?: boolean;
}) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>(
    {},
  );
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card grid sm:grid-cols-2 gap-5"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const result = schema.safeParse(
          Object.fromEntries(new FormData(e.currentTarget)),
        );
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
          router.push("/onboarding/thanks");
        } catch {
          setBusy(false);
          setErrors({ form: ["Unable to submit. Please try again."] });
        }
      }}
    >
      {fields.map(([key, label, options]) => {
        const props = {
          name: key,
          required: !key.endsWith("Url"),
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
                key={key === "plan" ? plan : key}
                defaultValue={key === "plan" ? plan : ""}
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
      {errors.form && <p role="alert">{errors.form}</p>}
      <button disabled={busy} className="btn sm:col-span-2">
        {busy ? "Submitting…" : "Submit details"}
      </button>
    </form>
  );
}
