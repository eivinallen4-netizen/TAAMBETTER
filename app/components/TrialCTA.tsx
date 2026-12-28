'use client';

import Link from 'next/link';
import { TRIAL, TRIAL_FROM_KEY } from '../lib/trial';

interface TrialCTAProps {
  children: React.ReactNode;
  className?: string;
  onOpen?: () => void;
}

/** The site's main button: opens the 7 free videos form. */
export default function TrialCTA({ children, className, onOpen }: TrialCTAProps) {
  return (
    <Link
      href={TRIAL.path}
      className={className}
      onClick={() => {
        onOpen?.();
        try {
          sessionStorage.setItem(TRIAL_FROM_KEY, window.location.pathname);
        } catch {
          // Private mode: closing the form just goes home.
        }
      }}
    >
      {children}
    </Link>
  );
}
