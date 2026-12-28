'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Arrow from '@/components/editorial/Arrow';
import SmsConsent from '../components/SmsConsent';
import { isPlausiblePhone } from '../lib/cta';
import { TRIAL_FROM_KEY } from '../lib/trial';
import { BUSINESS } from '@/lib/business';

/** Back to the page the visitor opened the form from, or home. */
function leaveForm() {
  let to = '/';
  try {
    const from = sessionStorage.getItem(TRIAL_FROM_KEY);
    if (from && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/free-video-offer')) to = from;
  } catch {
    // Private mode: go home.
  }
  window.location.href = to;
}

type Step = 1 | 2 | 3 | 'confirmation';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidPhone(phone: string) {
  return isPlausiblePhone(phone);
}

const emptyFormState = {
  name: '',
  businessName: '',
  phone: '',
  salesRange: '',
  // 'yes' only when the visitor ticks the optional text-message box. Never pre-checked.
  smsConsent: '',
};

export default function FreeVideoOfferPage() {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState(emptyFormState);
  const [dirty, setDirty] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        requestClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dirty]);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  function requestClose() {
    if (dirty) {
      setShowExitConfirm(true);
    } else {
      leaveForm();
    }
  }

  function discardAndClose() {
    setShowExitConfirm(false);
    leaveForm();
  }

  function updateField(field: keyof typeof emptyFormState, value: string) {
    setDirty(true);
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function goNext() {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  }

  function goBack() {
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  }

  async function handleSubmit() {
    // The free videos are only for businesses already making sales, so a zero-sales answer isn't sent.
    if (form.salesRange === '0') {
      setStep('confirmation');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch('/api/free-video-offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          business_name: form.businessName.trim(),
          sales_range: form.salesRange,
          sms_consent: form.smsConsent === 'yes',
        }),
      });
      if (!res.ok) throw new Error('Submission failed');
      setStep('confirmation');
    } catch {
      setSubmitError("Something went wrong sending that. Mind trying again?");
    } finally {
      setSubmitting(false);
    }
  }

  const step1Valid = form.name.trim() !== '';
  const step2Valid = form.businessName.trim() !== '' && isValidPhone(form.phone);
  const step3Valid = form.salesRange !== '';

  const stepNumber = step === 'confirmation' ? null : step;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="7 free videos form"
      tabIndex={-1}
      className="fixed inset-0 z-[100] tone-orange overflow-y-auto outline-none"
    >
      {/* Header: progress + close */}
      <div className="sticky top-0 z-10 bg-taam-orange border-b-2 border-white/40">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          {stepNumber ? (
            <div className="flex items-center gap-3 flex-1">
              <span className="eyebrow shrink-0">
                STEP {stepNumber} OF 3
              </span>
              <div className="flex-1 h-[3px] bg-white/30 overflow-hidden max-w-xs">
                <div
                  className="h-full bg-white transition-all duration-500"
                  style={{ width: `${(stepNumber / 3) * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close form"
            className="ml-4 shrink-0 hover:opacity-70 transition"
          >
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <form
        className="max-w-3xl mx-auto px-6 py-14 md:py-20"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 1 && step1Valid) goNext();
          else if (step === 2 && step2Valid) goNext();
          else if (step === 3 && step3Valid && !submitting) handleSubmit();
        }}
      >
        {step === 1 && (
          <StepName value={form.name} onChange={(value) => updateField('name', value)} />
        )}
        {step === 2 && (
          <StepCompanyInfo
            businessName={form.businessName}
            phone={form.phone}
            onBusinessNameChange={(value) => updateField('businessName', value)}
            onPhoneChange={(value) => updateField('phone', value)}
            smsConsent={form.smsConsent === 'yes'}
            onSmsConsentChange={(checked) => updateField('smsConsent', checked ? 'yes' : '')}
          />
        )}
        {step === 3 && (
          <StepSalesRange value={form.salesRange} onChange={(value) => updateField('salesRange', value)} submitError={submitError} />
        )}
        {step === 'confirmation' && <Confirmation name={form.name} phone={form.phone} noSalesYet={form.salesRange === '0'} />}

        {step !== 'confirmation' && (
          <div className="flex items-center justify-between mt-10">
            {step === 2 || step === 3 ? (
              <button
                type="button"
                onClick={goBack}
                className="eyebrow link-line py-3"
              >
                ← Back
              </button>
            ) : (
              <span />
            )}

            {step === 3 ? (
              <button
                type="submit"
                disabled={!step3Valid || submitting}
                className="btn btn-solid disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                {submitting ? 'Sending…' : <>Get my 7 free videos <Arrow dir="right" /></>}
              </button>
            ) : (
              <button
                type="submit"
                disabled={step === 1 ? !step1Valid : !step2Valid}
                className="btn btn-solid disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
              >
                {step === 1 ? 'Continue' : 'Last question'} <Arrow dir="right" />
              </button>
            )}
          </div>
        )}
      </form>

      {showExitConfirm && (
        <div className="fixed inset-0 z-[110] bg-black/60 flex items-center justify-center px-6">
          <div className="tone-ink rounded-[var(--radius-card)] max-w-sm w-full p-8">
            <h3 className="display display-sm mb-3">Discard your progress?</h3>
            <p className="text-sm text-white/70 mb-6">Your answers won&apos;t be saved if you close this now.</p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 btn btn-ghost justify-center !px-4"
              >
                Keep Going
              </button>
              <button
                type="button"
                onClick={discardAndClose}
                className="flex-1 btn justify-center !px-4 bg-taam-orange text-white hover:bg-white hover:text-taam-near-black"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StepName({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <h1 className="display display-md mb-5">GET YOUR 7 FREE VIDEOS</h1>
      <p className="lede mb-4 text-white/85">
        Shorts, reels or long-form, made for your business. Only for businesses that are already open and making sales.
      </p>
      <p className="mb-10 text-sm font-semibold text-white/85">
        Three quick questions, under a minute. Then we call you to set up your videos.
      </p>
      <div className="space-y-5">
        <div>
          <label className="block eyebrow mb-2" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            autoFocus
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full px-0 py-3 bg-transparent border-0 border-b-2 border-white/50 focus:border-white outline-none text-white text-xl font-semibold placeholder-white/50 transition"
            placeholder="Your Name"
          />
        </div>
      </div>
    </div>
  );
}

function StepCompanyInfo({
  businessName,
  phone,
  onBusinessNameChange,
  onPhoneChange,
  smsConsent,
  onSmsConsentChange,
}: {
  businessName: string;
  phone: string;
  onBusinessNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  smsConsent: boolean;
  onSmsConsentChange: (checked: boolean) => void;
}) {
  const inputClass =
    'w-full px-0 py-3 bg-transparent border-0 border-b-2 border-white/50 focus:border-white outline-none text-white text-xl font-semibold placeholder-white/50 transition';

  return (
    <div>
      <h1 className="display display-md mb-5">Where do we reach you?</h1>
      <p className="lede mb-10 text-white/85">We call this number to set up your 7 videos. A real person, no bots.</p>
      <div className="space-y-5">
        <div>
          <label className="block eyebrow mb-2" htmlFor="company">
            What&apos;s your company name?
          </label>
          <input
            id="company"
            type="text"
            autoComplete="organization"
            autoFocus
            required
            value={businessName}
            onChange={(e) => onBusinessNameChange(e.target.value)}
            className={inputClass}
            placeholder="Your Company"
          />
        </div>
        <div>
          <label className="block eyebrow mb-2" htmlFor="phone">
            What&apos;s your number?
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            className={inputClass}
            placeholder="(555) 123-4567"
          />
        </div>
      </div>
      <SmsConsent id="fvo-sms" checked={smsConsent} onChange={onSmsConsentChange} />
      <p className="mt-6 text-sm text-white/80">
        By sending this you agree to our{' '}
        <Link href="/terms" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
          Terms and Conditions
        </Link>{' '}
        and{' '}
        <Link href="/privacy" target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-white">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

function StepSalesRange({
  value,
  onChange,
  submitError,
}: {
  value: string;
  onChange: (v: string) => void;
  submitError: string | null;
}) {
  return (
    <div>
      <h1 className="display display-md mb-5">Last question.</h1>
      <p className="lede mb-10 text-white/85">How many sales have you made this year? A rough number is fine.</p>
      <div className="space-y-3" role="radiogroup" aria-label="Sales range">
        {[
          { value: '0', label: '0' },
          { value: '1-5', label: '1-5' },
          { value: '5-15', label: '5-15' },
          { value: '15-45', label: '15-45' },
          { value: '45+', label: '45+' },
        ].map((opt) => {
          const selected = value === opt.value;
          return (
            <label
              key={opt.value}
              className={`flex items-center gap-4 rounded-full px-6 py-4 cursor-pointer transition ${
                selected ? 'bg-white text-taam-near-black' : 'shadow-[inset_0_0_0_2px_rgba(255,255,255,0.55)] hover:shadow-[inset_0_0_0_2px_#fff]'
              }`}
            >
              <input
                type="radio"
                name="sales_range"
                value={opt.value}
                checked={selected}
                onChange={() => onChange(opt.value)}
                className="accent-taam-near-black w-5 h-5 shrink-0"
              />
              <span className="font-semibold">{opt.label}</span>
            </label>
          );
        })}
      </div>
      {submitError && <p className="mt-4 inline-block rounded-lg bg-taam-near-black px-4 py-3 text-sm font-semibold">{submitError}</p>}
    </div>
  );
}

function Confirmation({ name, phone, noSalesYet }: { name: string; phone: string; noSalesYet: boolean }) {
  const firstName = name.trim().split(/\s+/)[0] || 'friend';
  if (noSalesYet) {
    return (
      <div className="text-center py-10">
        <h1 className="display display-lg mb-6">Not quite yet</h1>
        <p className="lede max-w-lg mx-auto mb-10">
          The 7 free videos are only for businesses that are already open and making sales. Once the first
          sales are in, come back and we&apos;ll get you started.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/tools" className="btn btn-solid">
            Try our free tools <Arrow dir="right" />
          </Link>
        </div>
        <Link
          href="/"
          className="block mx-auto mt-8 eyebrow opacity-80 hover:opacity-100 transition"
        >
          Close
        </Link>
      </div>
    );
  }

  return (
    <div className="text-center py-10">
      <h1 className="display display-lg mb-6">You&apos;re in, {firstName}.</h1>
      <p className="lede max-w-lg mx-auto mb-10">
        We&apos;ll call you at {phone.trim()} within 1 business day to set up your 7 videos.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link href="/work" className="btn btn-solid">
          See our work <Arrow dir="right" />
        </Link>
      </div>
      <p className="font-semibold max-w-lg mx-auto mt-8">
        Rather not wait? Call{' '}
        <a href={BUSINESS.phoneHref} className="link-line">
          {BUSINESS.phone}
        </a>
        .
      </p>
      <Link
        href="/"
        className="block mx-auto mt-8 eyebrow opacity-80 hover:opacity-100 transition"
      >
        Close
      </Link>
    </div>
  );
}
