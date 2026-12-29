'use client';

import { useEffect } from 'react';

/** Counts a private booking link as opened. From the browser, so link previews in texts and DMs don't count. */
export default function CountOpen({ token }: { token: string }) {
  useEffect(() => {
    fetch('/api/crm/public/public_get_appointment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    }).catch(() => undefined);
  }, [token]);
  return null;
}
