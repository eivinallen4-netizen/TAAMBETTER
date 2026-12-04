import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import CrmEmbed from '@/components/CrmEmbed';
import { SMS_CONSENT_LABEL, SMS_CONSENT_VERSION, SMS_DISCLOSURES } from '@/app/lib/legal';

// Private pages sent to one person: never indexed, and the address is not passed on.
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: 'no-referrer' };

// The booking pages (/c/meet/…, /c/book/…) show a text message opt-in. They read TAAM's exact
// wording from here, so every opt-in matches the contact form, the Terms and the Privacy Policy.
const SMS_CONSENT = {
  version: SMS_CONSENT_VERSION,
  label: SMS_CONSENT_LABEL,
  disclosures: SMS_DISCLOSURES,
  termsUrl: '/terms#text-messages',
  privacyUrl: '/privacy#text-messages',
};

export default function PublicCrmLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.__CRM_SMS_CONSENT__=${JSON.stringify(SMS_CONSENT).replace(/</g, '\\u003c')};`,
        }}
      />
      <CrmEmbed>{children}</CrmEmbed>
    </>
  );
}
