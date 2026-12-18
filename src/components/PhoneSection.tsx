import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

// Keep the same fields mounted when rotating a phone or resizing a window.
export function PhoneSection({ title, children, initial = false, requiredOpen = false, hint }: {
  title: string; children: ReactNode; initial?: boolean; requiredOpen?: boolean; hint?: string;
}) {
  const [expanded, setOpen] = useState(initial);
  const open = expanded || requiredOpen;
  const id = useId();
  return (
    <div className="phone-section" data-expanded={open}>
      <button type="button" className="phone-toggle" disabled={requiredOpen} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(value => !value)}>
        <span>{title}{hint && <small>{hint}</small>}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={id} className="phone-content">{children}</div>
    </div>
  );
}
