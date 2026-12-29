'use client';

import { useEffect, useRef } from 'react';
import { SIGNED_IN_HINT } from '@/lib/referrals/program';

export interface MyDetails {
  name?: string;
  email?: string;
  phone?: string;
}

/** Hands a signed-in person's own details to a form once, so it can fill itself in. */
export function useMyDetails(onFound: (me: MyDetails) => void) {
  const found = useRef(onFound);
  useEffect(() => {
    if (!document.cookie.includes(`${SIGNED_IN_HINT}=1`)) return;
    fetch('/api/referrals/me')
      .then((res) => (res.ok ? (res.json() as Promise<MyDetails>) : null))
      .then((me) => me?.email && found.current(me))
      .catch(() => undefined);
  }, []);
}
