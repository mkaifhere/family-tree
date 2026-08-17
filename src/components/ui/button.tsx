import { ButtonHTMLAttributes } from "react";
import Link from "next/link";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; href?: string };

const styles: Record<Variant, string> = {
  primary: "bg-ink text-parchment hover:bg-ink/90",
  secondary: "bg-transparent border border-ink text-ink hover:bg-ink hover:text-parchment",
  ghost: "bg-transparent text-ink hover:bg-line/40",
  danger: "bg-danger text-white hover:bg-danger/90",
};

export function Button({ variant = "primary", className = "", href, children, ...props }: Props) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass ${styles[variant]} ${className}`;
  if (href) {
    return <Link href={href} className={cls}>{children}</Link>;
  }
  return <button className={cls} {...props}>{children}</button>;
}
