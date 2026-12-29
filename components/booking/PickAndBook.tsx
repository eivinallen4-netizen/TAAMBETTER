'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import BookingShell from './BookingShell';
import TimePicker from './TimePicker';

/** A whole booking page: the headline says "pick a time" until it says "you're booked". */
export default function PickAndBook({ title, above, below, ...picker }: ComponentProps<typeof TimePicker> & { title: ReactNode; /** Shown over the calendar. */ above?: ReactNode; /** Shown under it until they book. */ below?: ReactNode }) {
  const [booked, setBooked] = useState(false);
  return (
    <BookingShell title={booked ? 'You’re booked.' : title} pose={booked ? 'wave' : 'phone'}>
      {above}
      <TimePicker {...picker} onBooked={(call) => { setBooked(true); picker.onBooked?.(call); }} />
      {!booked && below}
    </BookingShell>
  );
}
