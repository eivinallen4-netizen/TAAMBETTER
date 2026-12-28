'use client';

import { useState, type ReactNode } from 'react';
import { Handshake, Plus } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Empty,
  Field,
  Input,
  LinkButton,
  Loaded,
  Modal,
  Notice,
  PageHeader,
  Stat,
  callOp,
  can,
  useBoot,
  useConfirm,
  useOp,
  useToast,
} from '@taam/crm/client';
import { SearchInput, SelectInput, Tabs, fieldClass } from '@/app/admin/components/crm-ui';
import type { Board, BoardAccount, BoardCommission, BoardReferral } from '@/lib/crm-site/referrals/module';
import {
  addDays,
  commissionCents,
  fullPayoutCents,
  NOT_COUNTED,
  PAYOUT_METHODS,
  payoutLabel,
  prettyDay,
  productLabel,
  REFERRAL,
  REFERRAL_PRODUCTS,
  STAGE_LABELS,
  usd,
  type DealType,
  type ReferralStage,
} from '@/lib/referrals/program';
import { ROUTINE, SCRIPTS } from './playbook';

// The referral program's desk: who to pay, which client payments to confirm, who sent whom, every
// sign-in, and what to say. Data and rules live in lib/crm-site/referrals and lib/referrals.
// Styling note: like the installs page, this never writes bg-surface or rounded-card itself.

type Tone = 'neutral' | 'brand' | 'ok' | 'warn' | 'bad';
type Tab = 'money' | 'referrals' | 'people' | 'logins' | 'playbook';
type Dialog =
  | { kind: 'sign'; referral: BoardReferral }
  | { kind: 'payment'; referral: BoardReferral }
  | { kind: 'pay'; commission: BoardCommission }
  | { kind: 'notes'; referral: BoardReferral }
  | { kind: 'person'; account: BoardAccount }
  | { kind: 'add' };

interface Login {
  id: string;
  method: string;
  user_agent: string;
  created_at: string;
  name: string;
  email: string;
}

const PERMISSION = 'referrals:manage';
const STAGE_TONE: Record<ReferralStage, Tone> = { new: 'brand', booked: 'warn', closed: 'ok', complete: 'ok', lost: 'neutral', ended: 'neutral' };
const FLAGS: Record<string, string> = { self: 'Used their own link', known: 'Already in the CRM before' };

const who = (a?: BoardAccount) => a?.name || a?.email || 'Unknown';
const business = (r?: BoardReferral) => r?.business_name || r?.name || 'Unknown';
const phoneText = (d: string) => (d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d);
const whenText = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/** "1,500.50" to 150050. 0 when it isn't an amount. */
const toCents = (text: string) => {
  const clean = text.replace(/[$,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : 0;
};

function browserOf(ua: string): string {
  const device = /iPhone|iPad/.test(ua) ? 'iPhone or iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : 'Unknown device';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
  return browser ? `${browser}, ${device}` : device;
}

/** One line of a list: what it is on the left, the amount and buttons on the right. */
function Line({ title, sub, side, actions }: { title: ReactNode; sub?: ReactNode; side?: ReactNode; actions?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line py-3 last:border-b-0">
      <div className="min-w-0 flex-1 basis-56">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">{title}</div>
        {sub && <div className="mt-0.5 text-sm text-muted">{sub}</div>}
      </div>
      {side && <div className="text-sm tabular-nums text-ink">{side}</div>}
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </li>
  );
}

/** Every dialog here: fields, one save, the server's own words when it says no. */
function FormModal({ title, description, save, ready = true, onSave, onClose, children }: { title: string; description?: string; save: string; ready?: boolean; onSave: () => Promise<void>; onClose: () => void; children: ReactNode }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    try {
      await onSave();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setBusy(false);
    }
  }
  return (
    <Modal
      title={title}
      description={description}
      onClose={busy ? () => undefined : onClose}
      footer={
        <>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button variant="primary" onClick={submit} busy={busy} disabled={!ready}>{save}</Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {error && <Notice>{error}</Notice>}
        {children}
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Modal>
  );
}

type Save = (op: string, input: object, message: string) => Promise<void>;
interface DialogProps {
  save: Save;
  onClose: () => void;
  today: string;
}

function SignModal({ referral: r, save, onClose, today }: DialogProps & { referral: BoardReferral }) {
  const [type, setType] = useState<DealType>(r.deal_type || 'monthly');
  const [amount, setAmount] = useState(r.base_cents ? String(r.base_cents / 100) : '');
  const [day, setDay] = useState(r.closed_on ?? today);
  const cents = toCents(amount);
  return (
    <FormModal
      title={`${business(r)} signed`}
      save="Save"
      ready={cents >= 100 && Boolean(day)}
      onClose={onClose}
      onSave={() => save('close_referral', { id: r.id, deal_type: type, base_cents: cents, closed_on: day }, `${business(r)} is signed`)}
    >
      <Field label="What they bought">
        <SelectInput className="w-full" value={type} onChange={(e) => setType(e.target.value as DealType)} options={[{ value: 'monthly', label: 'Monthly plan' }, { value: 'one_time', label: 'One-time project' }]} />
      </Field>
      <Field label={type === 'monthly' ? 'Monthly retainer' : 'Project price'} required hint={`Leave out ${NOT_COUNTED}.`}>
        <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="3,000" autoFocus />
      </Field>
      <Field label="First payment expected" required>
        <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
      </Field>
      {cents >= 100 && (
        <p className="text-sm text-muted">
          {type === 'monthly'
            ? `Pays the referrer ${usd(commissionCents(cents, 1))} for month 1, then ${usd(commissionCents(cents, 2))} a month. Up to ${usd(fullPayoutCents(cents))}.`
            : `Pays the referrer ${usd(fullPayoutCents(cents, 'one_time'))}, once.`}
        </p>
      )}
    </FormModal>
  );
}

function PaymentModal({ referral: r, save, onClose, today }: DialogProps & { referral: BoardReferral }) {
  const [amount, setAmount] = useState(String(r.base_cents / 100));
  const [day, setDay] = useState(today);
  const month = r.next?.month_number ?? 1;
  const cents = toCents(amount);
  return (
    <FormModal
      title={`${business(r)} paid`}
      description={r.deal_type === 'monthly' ? `Month ${month} of ${r.payments_total}.` : undefined}
      save="Save payment"
      ready={cents >= 100 && Boolean(day)}
      onClose={onClose}
      onSave={() => save('record_client_payment', { id: r.id, month_number: month, client_paid_on: day, base_cents: cents }, 'Payment saved')}
    >
      <Field label="Day they paid" required>
        <Input type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} />
      </Field>
      <Field label="What they paid" required hint={`Leave out ${NOT_COUNTED}.`}>
        <Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      {cents >= 100 && day && (
        <p className="text-sm text-muted">
          You owe the referrer {usd(commissionCents(cents, month))}, around {prettyDay(addDays(day, REFERRAL.payAfterDays))}.
        </p>
      )}
    </FormModal>
  );
}

function PayModal({ commission: c, account, save, onClose, today }: DialogProps & { commission: BoardCommission; account?: BoardAccount }) {
  const [method, setMethod] = useState(account?.payout_method || 'direct_deposit');
  const [day, setDay] = useState(today);
  const [note, setNote] = useState('');
  return (
    <FormModal
      title={`Paid ${who(account)} ${usd(c.amount_cents)}`}
      description="Send the money first. This only keeps the record."
      save="Mark paid"
      ready={Boolean(day)}
      onClose={onClose}
      onSave={() => save('mark_commission_paid', { id: c.id, paid_on: day, method, note }, `${who(account)} is marked paid`)}
    >
      <Field label="How you paid">
        <SelectInput className="w-full" value={method} onChange={(e) => setMethod(e.target.value)} options={[...PAYOUT_METHODS, { value: 'other', label: 'Other' }]} />
      </Field>
      <Field label="Day you paid" required>
        <Input type="date" max={today} value={day} onChange={(e) => setDay(e.target.value)} />
      </Field>
      <Field label="Note" hint="A confirmation number, or who handed over the cash. No bank details.">
        <Input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormModal>
  );
}

function NotesModal({ referral: r, save, onClose }: DialogProps & { referral: BoardReferral }) {
  const [notes, setNotes] = useState(r.notes);
  return (
    <FormModal title={`Notes on ${business(r)}`} description="Only the team sees these." save="Save" onClose={onClose} onSave={() => save('update_referral', { id: r.id, notes }, 'Notes saved')}>
      <Field label="Notes">
        <textarea className={fieldClass} rows={5} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </FormModal>
  );
}

function PersonModal({ account: a, save, onClose }: DialogProps & { account: BoardAccount }) {
  const [method, setMethod] = useState(a.payout_method);
  const [notes, setNotes] = useState(a.admin_notes);
  return (
    <FormModal title={who(a)} description={a.email} save="Save" onClose={onClose} onSave={() => save('update_referral_account', { id: a.id, payout_method: method, admin_notes: notes }, 'Saved')}>
      <Field label="How they want to be paid">
        <SelectInput className="w-full" value={method} onChange={(e) => setMethod(e.target.value)} options={[{ value: '', label: 'Not picked yet' }, ...PAYOUT_METHODS]} />
      </Field>
      <Field label="Notes" hint="Only the team sees these. Never put bank details here.">
        <textarea className={fieldClass} rows={4} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </FormModal>
  );
}

function AddModal({ accounts, save, onClose }: DialogProps & { accounts: BoardAccount[] }) {
  const [f, setF] = useState({ referrer_email: '', referrer_name: '', business_name: '', name: '', email: '', phone: '' });
  const [products, setProducts] = useState<string[]>([]);
  const field = (key: keyof typeof f) => ({ value: f[key], onChange: (e: { target: { value: string } }) => setF({ ...f, [key]: e.target.value }) });
  return (
    <FormModal
      title="Add a referral"
      description="For when someone tells you by phone or in person, without a link."
      save="Add"
      ready={Boolean(f.referrer_email.trim() && f.business_name.trim())}
      onClose={onClose}
      onSave={() => save('add_referral', { ...f, products }, `${f.business_name} added`)}
    >
      <Field label="Referrer's email" required hint="New here? They get an account and can sign in with this email.">
        <Input type="email" list="ref-people" autoFocus {...field('referrer_email')} />
      </Field>
      <datalist id="ref-people">{accounts.map((a) => <option key={a.id} value={a.email}>{a.name}</option>)}</datalist>
      <Field label="Referrer's name"><Input {...field('referrer_name')} /></Field>
      <Field label="Business they sent" required><Input {...field('business_name')} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact person"><Input {...field('name')} /></Field>
        <Field label="Phone"><Input type="tel" {...field('phone')} /></Field>
      </div>
      <Field label="Email"><Input type="email" {...field('email')} /></Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink">Might need</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {REFERRAL_PRODUCTS.map((p) => (
            <label key={p.value} className="flex items-center gap-2 text-sm text-ink">
              <input type="checkbox" checked={products.includes(p.value)} onChange={(e) => setProducts(e.target.checked ? [...products, p.value] : products.filter((v) => v !== p.value))} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>
    </FormModal>
  );
}

function Logins() {
  const state = useOp<{ logins: Login[] }>('list_referral_logins');
  return (
    <Loaded state={state}>
      {({ logins }) => (
        <Card title="Every sign-in" subtitle="The latest 200, newest first.">
          {logins.length === 0 ? (
            <Empty title="Nobody has signed in yet" icon={Handshake} />
          ) : (
            <ul>
              {logins.map((l) => (
                <Line key={l.id} title={l.name || l.email} sub={l.name ? l.email : undefined} side={`${whenText(l.created_at)} · ${l.method === 'google' ? 'Google' : 'Email code'} · ${browserOf(l.user_agent)}`} />
              ))}
            </ul>
          )}
        </Card>
      )}
    </Loaded>
  );
}

function Playbook() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        {SCRIPTS.map((s) => (
          <Card key={s.title} title={s.title} subtitle={s.when} action={<CopyButton text={s.text} />}>
            <p className="text-sm leading-relaxed text-ink">{s.text}</p>
          </Card>
        ))}
      </div>
      <Card title="How to run it">
        <ul>{ROUTINE.map((r) => <Line key={r.when} title={r.when} sub={r.todo} />)}</ul>
      </Card>
    </div>
  );
}

function Screen() {
  const boot = useBoot();
  const toast = useToast();
  const confirm = useConfirm();
  const state = useOp<Board>('list_referrals');
  const [tab, setTab] = useState<Tab>('money');
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  /** Throws what the server said, so an open dialog can show it. */
  const save: Save = async (op, input, message) => {
    await callOp(boot, op, input as Record<string, unknown>);
    toast(message);
    setDialog(null);
    state.reload();
  };
  /** The same for a plain button: ask first when it matters, and show a refusal as a toast. */
  async function act(op: string, input: object, message: string, ask?: { title: string; body: string; confirmLabel: string }) {
    if (ask && !(await confirm(ask))) return;
    try {
      await save(op, input, message);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Something went wrong', { tone: 'bad' });
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Referrals"
        subtitle="Who sent whom, what clients paid, and who you owe."
        actions={
          <>
            <CopyButton text="https://www.taammarketing.com/refer" label="Copy sign-up link" />
            <Button variant="primary" onClick={() => setDialog({ kind: 'add' })}>
              <Plus className="size-4" aria-hidden />
              Add referral
            </Button>
          </>
        }
      />
      <Loaded state={state} skeleton="cards">
        {(data) => {
          const people = new Map(data.accounts.map((a) => [a.id, a]));
          const sent = new Map(data.referrals.map((r) => [r.id, r]));
          const owed = data.commissions.filter((c) => !c.paid_on);
          const paid = data.commissions.filter((c) => c.paid_on).sort((a, b) => (b.paid_on ?? '').localeCompare(a.paid_on ?? ''));
          const waiting = data.referrals.filter((r) => r.next).sort((a, b) => (a.next?.expected_on ?? '').localeCompare(b.next?.expected_on ?? ''));
          const due = owed.filter((c) => c.due_on <= data.today);
          const sum = (rows: BoardCommission[]) => rows.reduce((t, c) => t + c.amount_cents, 0);
          const newest = new Map<string, number>();
          for (const c of data.commissions) newest.set(c.referral_id, Math.max(newest.get(c.referral_id) ?? 0, c.month_number));
          const q = search.trim().toLowerCase();
          const hit = (...parts: string[]) => !q || parts.join(' ').toLowerCase().includes(q);
          const monthText = (c: BoardCommission) => (sent.get(c.referral_id)?.deal_type === 'one_time' ? 'one-time project' : `month ${c.month_number}`);
          const props = { save, onClose: close, today: data.today };

          return (
            <>
              <Tabs<Tab>
                label="Referral program"
                value={tab}
                onChange={(t) => { setTab(t); setSearch(''); }}
                options={[
                  { value: 'money', label: 'Money', count: owed.length },
                  { value: 'referrals', label: 'Referrals', count: data.referrals.length },
                  { value: 'people', label: 'People', count: data.accounts.length },
                  { value: 'logins', label: 'Logins' },
                  { value: 'playbook', label: 'What to say' },
                ]}
              />

              {tab === 'money' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <Stat label="Pay now" value={usd(sum(due))} tone={due.length ? 'bad' : undefined} />
                    <Stat label="Owed in total" value={usd(sum(owed))} />
                    <Stat label="Paid so far" value={usd(sum(paid))} />
                    <Stat label="Clients signed" value={data.referrals.filter((r) => ['closed', 'complete', 'ended'].includes(r.stage)).length} />
                  </div>
                  <Card title="Pay these people" subtitle="You send the money yourself, then mark it here.">
                    {owed.length === 0 ? (
                      <p className="text-sm text-muted">Nobody is owed anything.</p>
                    ) : (
                      <ul>
                        {owed.map((c) => {
                          const a = people.get(c.account_id);
                          return (
                            <Line
                              key={c.id}
                              title={<>{who(a)} {c.due_on < data.today ? <Badge tone="bad">Late</Badge> : c.due_on === data.today ? <Badge tone="warn">Today</Badge> : null}</>}
                              sub={`For ${business(sent.get(c.referral_id))}, ${monthText(c)}. ${payoutLabel(a?.payout_method ?? '') || 'Ask how they want to be paid'}${a?.phone ? `, ${a.phone}` : ''}.`}
                              side={<><strong>{usd(c.amount_cents)}</strong> by {prettyDay(c.due_on)}</>}
                              actions={
                                <>
                                  {newest.get(c.referral_id) === c.month_number && (
                                    <Button size="sm" variant="ghost" onClick={() => void act('undo_client_payment', { id: c.id }, 'Payment taken back', { title: 'Take back this client payment?', body: 'Use this when it was a mistake or the payment bounced. The payout goes away too.', confirmLabel: 'Take it back' })}>
                                      Undo
                                    </Button>
                                  )}
                                  <Button size="sm" variant="primary" onClick={() => setDialog({ kind: 'pay', commission: c })}>Mark paid</Button>
                                </>
                              }
                            />
                          );
                        })}
                      </ul>
                    )}
                  </Card>
                  <Card title="Did these clients pay?" subtitle="Say yes when their payment lands. If they left, stop it here.">
                    {waiting.length === 0 ? (
                      <p className="text-sm text-muted">No client payments to wait for.</p>
                    ) : (
                      <ul>
                        {waiting.map((r) => (
                          <Line
                            key={r.id}
                            title={<>{business(r)} {r.next && r.next.expected_on < data.today && <Badge tone="warn">Check this</Badge>}</>}
                            sub={`${usd(r.base_cents)}${r.deal_type === 'monthly' ? ` a month, month ${r.next?.month_number} of ${r.payments_total}` : ', one time'}. Sent by ${who(people.get(r.account_id))}.`}
                            side={r.next && `Expected ${prettyDay(r.next.expected_on)}`}
                            actions={
                              <>
                                <Button size="sm" variant="ghost" onClick={() => void act('update_referral', { id: r.id, status: 'ended' }, `${business(r)} marked as left`, { title: `${business(r)} left?`, body: 'No more months will count. What you already owe stays owed.', confirmLabel: 'They left' })}>
                                  Client left
                                </Button>
                                <Button size="sm" variant="primary" onClick={() => setDialog({ kind: 'payment', referral: r })}>They paid</Button>
                              </>
                            }
                          />
                        ))}
                      </ul>
                    )}
                  </Card>
                  {paid.length > 0 && (
                    <Card title="Already paid">
                      <ul>
                        {paid.map((c) => (
                          <Line
                            key={c.id}
                            title={who(people.get(c.account_id))}
                            sub={`For ${business(sent.get(c.referral_id))}, ${monthText(c)}.${c.paid_note ? ` ${c.paid_note}` : ''}`}
                            side={<><strong>{usd(c.amount_cents)}</strong> on {prettyDay(c.paid_on ?? '')}, {(payoutLabel(c.paid_method) || 'other').toLowerCase()}</>}
                            actions={<Button size="sm" variant="ghost" onClick={() => void act('unmark_commission_paid', { id: c.id }, 'Back to owed', { title: 'Not paid after all?', body: 'It goes back on the list of people to pay.', confirmLabel: 'Put it back' })}>Undo</Button>}
                          />
                        ))}
                      </ul>
                    </Card>
                  )}
                </div>
              )}

              {tab === 'referrals' && (
                <Card>
                  <SearchInput label="Search referrals" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-2 max-w-sm" />
                  {data.referrals.length === 0 ? (
                    <Empty title="No referrals yet" icon={Handshake}>Send three happy clients the sign-up link today. “What to say” has the message.</Empty>
                  ) : (
                    <ul>
                      {data.referrals
                        .filter((r) => hit(r.business_name, r.name, r.email, r.phone, who(people.get(r.account_id))))
                        .map((r) => (
                          <Line
                            key={r.id}
                            title={
                              <>
                                {business(r)} <Badge tone={STAGE_TONE[r.stage]}>{STAGE_LABELS[r.stage]}</Badge>
                                {FLAGS[r.flag] && <Badge tone="warn">{FLAGS[r.flag]}</Badge>}
                              </>
                            }
                            sub={
                              <>
                                <p>Sent by {who(people.get(r.account_id))} on {prettyDay(r.created_at)}{r.products.length ? `. Wants: ${r.products.map(productLabel).join(', ')}` : ''}</p>
                                <p>
                                  {[r.name, r.email].filter(Boolean).join(', ')}{' '}
                                  {r.phone && <a className="font-medium text-brand-ink" href={`tel:+1${r.phone}`}>{phoneText(r.phone)}</a>}
                                </p>
                                {r.notes && <p className="text-ink">{r.notes}</p>}
                              </>
                            }
                            side={r.full_cents ? `${usd(r.base_cents)}${r.deal_type === 'monthly' ? '/mo' : ''}, paid ${r.payments_in} of ${r.payments_total}` : undefined}
                            actions={
                              <>
                                {r.client_id && <LinkButton size="sm" href={`/leads/${r.client_id}`}>Open lead</LinkButton>}
                                <Button size="sm" onClick={() => setDialog({ kind: 'notes', referral: r })}>Notes</Button>
                                {(r.stage === 'new' || r.stage === 'booked') && (
                                  <>
                                    <Button size="sm" onClick={() => void act('update_referral', { id: r.id, status: 'lost' }, 'Marked as not signing')}>Didn’t sign</Button>
                                    <Button size="sm" variant="primary" onClick={() => setDialog({ kind: 'sign', referral: r })}>Signed</Button>
                                  </>
                                )}
                                {r.stage === 'closed' && <Button size="sm" onClick={() => setDialog({ kind: 'sign', referral: r })}>Change amount</Button>}
                                {r.stage === 'lost' && <Button size="sm" onClick={() => void act('update_referral', { id: r.id, status: 'new' }, 'Reopened')}>Reopen</Button>}
                                {r.stage === 'ended' && <Button size="sm" onClick={() => void act('update_referral', { id: r.id, status: 'closed' }, 'They’re back')}>They came back</Button>}
                              </>
                            }
                          />
                        ))}
                    </ul>
                  )}
                </Card>
              )}

              {tab === 'people' && (
                <Card>
                  <SearchInput label="Search people" value={search} onChange={(e) => setSearch(e.target.value)} className="mb-2 max-w-sm" />
                  {data.accounts.length === 0 ? (
                    <Empty title="Nobody has joined yet" icon={Handshake} />
                  ) : (
                    <ul>
                      {data.accounts
                        .filter((a) => hit(a.name, a.email, a.phone))
                        .map((a) => (
                          <Line
                            key={a.id}
                            title={<>{who(a)} {a.status !== 'active' && <Badge tone="warn">Paused</Badge>}</>}
                            sub={
                              <>
                                <p>{[a.name ? a.email : '', a.phone, payoutLabel(a.payout_method)].filter(Boolean).join(', ')}</p>
                                <p>{a.last_login_at ? `Last login ${whenText(a.last_login_at)}, ${a.login_count} in total` : 'Never logged in'}</p>
                                {a.admin_notes && <p className="text-ink">{a.admin_notes}</p>}
                              </>
                            }
                            side={
                              <>
                                <p>{a.clicks} link opens, {a.referrals} sent, {a.signed} signed</p>
                                <p className="text-muted">{usd(a.earned_cents)} earned, {usd(a.owed_cents)} owed</p>
                              </>
                            }
                            actions={
                              <>
                                <Button size="sm" onClick={() => setDialog({ kind: 'person', account: a })}>Edit</Button>
                                {a.status === 'active' ? (
                                  <Button size="sm" onClick={() => void act('update_referral_account', { id: a.id, status: 'paused' }, `${who(a)} is paused`, { title: `Pause ${who(a)}?`, body: 'Their links stop working and nothing new counts. What you owe them stays owed.', confirmLabel: 'Pause' })}>Pause</Button>
                                ) : (
                                  <Button size="sm" onClick={() => void act('update_referral_account', { id: a.id, status: 'active' }, `${who(a)} is back on`)}>Turn on</Button>
                                )}
                              </>
                            }
                          />
                        ))}
                    </ul>
                  )}
                </Card>
              )}

              {tab === 'logins' && <Logins />}
              {tab === 'playbook' && <Playbook />}

              {dialog?.kind === 'sign' && <SignModal {...props} referral={dialog.referral} />}
              {dialog?.kind === 'payment' && <PaymentModal {...props} referral={dialog.referral} />}
              {dialog?.kind === 'pay' && <PayModal {...props} commission={dialog.commission} account={people.get(dialog.commission.account_id)} />}
              {dialog?.kind === 'notes' && <NotesModal {...props} referral={dialog.referral} />}
              {dialog?.kind === 'person' && <PersonModal {...props} account={dialog.account} />}
              {dialog?.kind === 'add' && <AddModal {...props} accounts={data.accounts} />}
            </>
          );
        }}
      </Loaded>
    </div>
  );
}

export default function ReferralsPage() {
  const boot = useBoot();
  if (!can(boot, PERMISSION)) {
    return (
      <div className="mx-auto max-w-6xl">
        <PageHeader title="Referrals" />
        <Notice tone="warn" title="Owner and admins only">Ask the owner for access to the referral program.</Notice>
      </div>
    );
  }
  return <Screen />;
}
