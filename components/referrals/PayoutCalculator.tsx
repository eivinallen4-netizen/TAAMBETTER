'use client';

import { useState } from 'react';
import { commissionCents, fullPayoutCents, paymentCount, REFERRAL, usd } from '@/lib/referrals/program';

/** Drag the client's monthly plan, see each month's payout. Bar heights follow the money. */
export default function PayoutCalculator() {
  const [dollars, setDollars] = useState(REFERRAL.exampleRetainerCents / 100);
  const base = dollars * 100;
  const months = Array.from({ length: paymentCount('monthly') }, (_, i) => ({ month: i + 1, cents: commissionCents(base, i + 1) }));

  return (
    <div>
      <div className="grid grid-cols-12 items-end gap-x-6 gap-y-10">
        <div className="col-span-12 lg:col-span-5">
          <label htmlFor="ref-plan" className="eyebrow block">They pay us each month</label>
          <output htmlFor="ref-plan" className="display mt-3 block text-[clamp(2.5rem,6vw,5rem)] tabular-nums">{usd(base)}</output>
          <input
            id="ref-plan"
            type="range"
            min={1000}
            max={10000}
            step={500}
            value={dollars}
            onChange={(e) => setDollars(Number(e.target.value))}
            className="mt-6 h-11 w-full cursor-pointer accent-taam-orange"
          />
        </div>
        <div className="col-span-12 lg:col-span-6 lg:col-start-7" aria-live="polite">
          <p className="eyebrow">You make up to</p>
          <p className="display mt-3 text-[clamp(4rem,13vw,11rem)] text-taam-orange tabular-nums">{usd(fullPayoutCents(base))}</p>
        </div>
      </div>
      <ol className="mt-14 grid grid-cols-5 items-end gap-2 md:mt-20 md:gap-4">
        {months.map((m) => (
          <li key={m.month}>
            <p className="mb-3 text-base font-extrabold tabular-nums sm:text-2xl md:text-4xl">{usd(m.cents)}</p>
            <div className={`rounded-t-2xl ${m.month === 1 ? 'h-56 bg-taam-orange md:h-72' : 'h-14 bg-white md:h-[4.5rem]'}`} />
            <p className="border-t-2 rule pt-3 text-xs font-bold md:text-base">
              Month {m.month}
              <span className="block font-semibold text-[color:var(--tone-muted)]">{m.month === 1 ? '20%' : '5%'}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
