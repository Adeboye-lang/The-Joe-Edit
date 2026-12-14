import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "gold" | "outline" | "ghost" | "light";

const styles: Record<Variant, string> = {
  primary: "bg-burgundy-800 text-ivory hover:bg-burgundy-900 shadow-[0_10px_24px_-14px_rgba(90,26,48,0.7)]",
  gold: "bg-gold-400 text-burgundy-950 hover:bg-gold-300 shadow-[0_10px_24px_-14px_rgba(180,143,82,0.8)]",
  outline: "border border-gold-400 bg-white text-burgundy-800 hover:bg-gold-100",
  ghost: "text-burgundy-800 hover:text-burgundy-600 px-0!",
  light: "border border-ivory/50 text-ivory hover:bg-ivory hover:text-burgundy-900",
};

export function buttonClass(variant: Variant = "primary", className = "") {
  return `inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-wide transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`;
}

type LinkButtonProps = Omit<ComponentProps<typeof Link>, "className"> & {
  variant?: Variant;
  className?: string;
  children: ReactNode;
};

export function LinkButton({ variant = "primary", className, children, ...props }: LinkButtonProps) {
  return (
    <Link className={buttonClass(variant, className)} {...props}>
      {children}
    </Link>
  );
}

type ExternalButtonProps = ComponentProps<"a"> & { variant?: Variant };

export function ExternalButton({ variant = "primary", className, children, ...props }: ExternalButtonProps) {
  return (
    <a className={buttonClass(variant, className)} target="_blank" rel="noopener noreferrer" {...props}>
      {children}
    </a>
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: Variant };

export function Button({ variant = "primary", className, children, type = "button", ...props }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, className)} {...props}>
      {children}
    </button>
  );
}
