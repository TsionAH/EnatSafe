import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const buttonClass = {
  primary:
    "bg-navy text-white hover:bg-indigo focus-visible:outline-teal",
  teal: "bg-teal text-white hover:bg-teal/90 focus-visible:outline-navy",
  quiet:
    "border border-navy/20 bg-white text-navy hover:bg-lavender focus-visible:outline-purple",
} as const;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof buttonClass;
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${buttonClass[variant]} ${className}`}
      {...props}
    />
  );
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center justify-center rounded-full bg-navy px-5 py-2 text-sm font-semibold text-white hover:bg-indigo focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
    >
      {children}
    </Link>
  );
}
