'use client';

import { REFERRAL_PRODUCTS } from '@/lib/referrals/program';

/** Tap-to-pick product pills. Any number can be on. */
export default function ProductPicker({ legend, value, onChange }: { legend: string; value: string[]; onChange: (next: string[]) => void }) {
  return (
    <fieldset>
      <legend className="eyebrow mb-4">{legend}</legend>
      <div className="flex flex-wrap gap-2.5">
        {REFERRAL_PRODUCTS.map((p) => {
          const on = value.includes(p.value);
          return (
            <label
              key={p.value}
              className={`cursor-pointer rounded-full px-5 py-3 font-semibold transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-white ${
                on ? 'bg-white text-taam-near-black' : 'shadow-[inset_0_0_0_2px_rgba(255,255,255,0.55)] hover:shadow-[inset_0_0_0_2px_#fff]'
              }`}
            >
              <input type="checkbox" className="sr-only" checked={on} onChange={() => onChange(on ? value.filter((v) => v !== p.value) : [...value, p.value])} />
              {p.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
