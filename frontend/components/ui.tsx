import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const buttonClass = {
  primary:
    "bg-forest text-white hover:bg-forest-deep focus-visible:outline-forest",
  teal: "bg-forest text-white hover:bg-forest-deep focus-visible:outline-forest",
  sos: "bg-sos text-white hover:bg-sos/90 focus-visible:outline-sos",
  quiet:
    "border border-forest/25 bg-white text-forest hover:bg-sand focus-visible:outline-forest",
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
      className="inline-flex min-h-11 items-center justify-center rounded-full bg-forest px-5 py-2 text-sm font-semibold text-white hover:bg-forest-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
    >
      {children}
    </Link>
  );
}
