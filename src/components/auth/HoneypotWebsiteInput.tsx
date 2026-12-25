interface HoneypotWebsiteInputProps {
  value: string;
  onChange: (value: string) => void;
}

/**
 * Visually hidden anti-bot honeypot field (`name="website"`).
 * Kept completely out of layout flow, keyboard tab order, and screen readers
 * so visible form spacing and human UX remain 100% unchanged.
 */
export function HoneypotWebsiteInput({ value, onChange }: HoneypotWebsiteInputProps) {
  return (
    <input
      type="text"
      name="website"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      className="fixed -left-[9999px] top-0 w-px h-px !m-0 p-0 border-0 opacity-0 pointer-events-none overflow-hidden"
    />
  );
}
