'use client';

import { formatCall, useBrowserZone } from './TimePicker';

/** A call's day and time in the reader's own time zone. */
export default function CallTime({ iso, className = '' }: { iso: string; className?: string }) {
  const zone = useBrowserZone();
  return (
    <time dateTime={iso} className={className}>
      {formatCall(iso, zone, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' })}
    </time>
  );
}
