/**
 * A box only bots fill in. The wording stays clear of anything a browser's autofill knows ("company",
 * "fax", "phone"): an autofilled trap makes a real person look like a bot.
 */
export default function SpamTrap({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>
        Leave this empty
        <input type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}
