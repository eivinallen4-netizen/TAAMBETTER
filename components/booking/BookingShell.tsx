import type { ReactNode } from 'react';
import Mascot, { type MascotPose } from '@/components/editorial/Mascot';

/** The frame every booking page shares: a headline and the mascot beside whatever they came to do. */
export default function BookingShell({ title, children, pose = 'phone' }: { title: ReactNode; children: ReactNode; pose?: MascotPose }) {
  return (
    <section className="tone-orange min-h-svh">
      <div className="gutter grid grid-cols-12 gap-x-6 gap-y-6 pt-20 pb-16 md:gap-y-10 md:pt-32 md:pb-20">
        <div className="col-span-12 lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <h1 className="display display-md break-words">{title}</h1>
            <Mascot pose={pose} size={288} priority className="mascot-pop mt-10 hidden h-auto w-64 lg:block" />
          </div>
        </div>
        <div className="col-span-12 lg:col-span-7 lg:col-start-6">{children}</div>
      </div>
    </section>
  );
}
