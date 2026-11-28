import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary";

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base =
    "inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";
  const styles =
    variant === "primary"
      ? "bg-gold-400 text-burgundy-900 shadow-md hover:bg-gold-300"
      : "border-2 border-burgundy-700 bg-transparent text-burgundy-800 hover:bg-burgundy-700/10";
  return (
    <button
      type={type}
      className={`${base} ${styles} ${className}`}
      {...rest}
    />
  );
}
