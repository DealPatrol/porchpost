"use client";
import { useState } from "react";
import { PRICE_PER_PLATFORM } from "../consent";

// Estimate only: buyers set the quantity (1–6) on the Stripe checkout page.
export default function PlatformPicker() {
  const [count, setCount] = useState(1);
  return (
    <label className="text-sm font-bold">
      How many platforms?
      <select
        value={count}
        onChange={(e) => setCount(Number(e.target.value))}
      >
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
      <span className="block mt-2 text-base text-slate-900" aria-live="polite">
        {count} × ${PRICE_PER_PLATFORM} = ${count * PRICE_PER_PLATFORM}/month
      </span>
    </label>
  );
}
