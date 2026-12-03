import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

// ---------- Button (shadcn-style, cva variants — DESIGN-CONTRACT §5.1 / §1.7(b)) ----------

// Neutral outline shared by `default`, `secondary` and `outline` call sites.
const neutralOutline =
  "border-border bg-surface text-text hover:border-primary-strong hover:bg-primary-soft hover:text-primary-strong";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md border text-sm font-semibold transition-[color,background-color,border-color,transform] duration-(--motion-hover) active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-raised disabled:text-text-secondary",
  {
    variants: {
      variant: {
        default: neutralOutline,
        secondary: neutralOutline,
        outline: neutralOutline,
        action:
          "border-action bg-action text-white hover:bg-action-hover active:bg-action-active",
        ghost: "border-transparent text-neutral-fg hover:bg-surface-raised hover:text-text",
        destructive: "border-destructive bg-destructive text-white hover:bg-destructive-hover",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 px-3",
        lg: "h-11 px-6",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

// ---------- Input (DESIGN-CONTRACT §5.5) ----------

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {}

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "flex h-10 w-full rounded-md border border-border bg-surface px-3 text-sm text-text transition-colors duration-(--motion-hover) pointer-coarse:text-md placeholder:text-text-muted focus-visible:border-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-invalid:border-destructive focus-visible:aria-invalid:outline-destructive disabled:cursor-not-allowed disabled:bg-surface-raised disabled:text-text-secondary",
        className,
      )}
      {...props}
    />
  );
}

// ---------- Label (visible labels — skill rule: placeholder-only is an anti-pattern) ----------

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {}

export function Label({ className, ...props }: LabelProps) {
  return <label className={cn("text-sm font-medium text-text", className)} {...props} />;
}

// ---------- Card (DESIGN-CONTRACT §5.6: border-first, no shadow, no hover lift) ----------

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-lg border border-border bg-surface p-6", className)}
      {...props}
    />
  );
}

export interface CardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /** h2 at page top level, h3 under an existing section heading (§2). */
  as?: "h2" | "h3";
}

export function CardTitle({ className, as: Heading = "h2", ...props }: CardTitleProps) {
  return <Heading className={cn("text-lg font-semibold text-text", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-text-muted", className)} {...props} />;
}

// ---------- Badge (DESIGN-CONTRACT §5.3: tint + label, 12/16 w600, r6, h20) ----------

export const badgeVariants = cva(
  "inline-flex h-5 items-center rounded-sm px-2 text-2xs font-semibold",
  {
    variants: {
      variant: {
        neutral: "bg-neutral-soft text-neutral-fg",
        subtle: "bg-neutral-soft text-text-secondary", /* Priority Low; InProgress uses neutral */
        info: "bg-info-soft text-info-fg",
        success: "bg-success-soft text-success-fg",
        warning: "bg-warning-soft text-warning-fg",
        danger: "bg-destructive-soft text-destructive",
        solid: "bg-primary-strong text-white",
        outline: "border border-border text-text-secondary",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
