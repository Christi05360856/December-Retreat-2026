import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from "react";

type CommonProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
};

function controlClass(hasError: boolean): string {
  return [
    "block w-full min-h-12 rounded-xl border bg-white px-4 py-3 text-base text-ink-900 shadow-sm",
    "placeholder:text-ink-500 focus:outline-none focus:ring-2 focus:ring-gold-500",
    "disabled:cursor-not-allowed disabled:bg-ivory-100 disabled:text-ink-500",
    hasError ? "border-burgundy-600" : "border-ink-500/40",
  ].join(" ");
}

function describedBy(
  id: string,
  error?: string,
  hint?: string
): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}

function Shell({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: CommonProps & { children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={id}
        className="mb-1.5 block text-sm font-semibold text-ink-900"
      >
        {label}
        {optional && (
          <span className="ml-1 font-normal text-ink-500">(optional)</span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-1 text-sm font-medium text-burgundy-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({
  id,
  label,
  error,
  hint,
  optional,
  ...rest
}: CommonProps & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "className">) {
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={controlClass(Boolean(error))}
        {...rest}
      />
    </Shell>
  );
}

export function SelectField({
  id,
  label,
  error,
  hint,
  optional,
  options,
  placeholder,
  ...rest
}: CommonProps & {
  options: readonly { value: string; label: string }[];
  placeholder: string;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id" | "className" | "children">) {
  return (
    <Shell id={id} label={label} error={error} hint={hint} optional={optional}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={controlClass(Boolean(error))}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Shell>
  );
}
