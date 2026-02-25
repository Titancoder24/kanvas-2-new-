"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import clsx from "clsx";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: clsx(
    "bg-blue-500 text-white",
    "hover:bg-blue-600",
    "active:bg-blue-600",
    "focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
  ),
  secondary: clsx(
    "bg-bg-elevated text-text-primary border border-border-primary",
    "hover:bg-bg-hover hover:border-border-primary",
    "active:bg-bg-active",
    "focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
  ),
  ghost: clsx(
    "bg-transparent text-text-secondary",
    "hover:bg-bg-hover hover:text-text-primary",
    "active:bg-bg-active",
    "focus-visible:ring-2 focus-visible:ring-blue-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
  ),
  danger: clsx(
    "bg-semantic-red text-white",
    "hover:bg-red-600",
    "active:bg-red-700",
    "focus-visible:ring-2 focus-visible:ring-red-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base"
  ),
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={clsx(
          "relative inline-flex items-center justify-center",
          "rounded-lg font-medium",
          "outline-none",
          "transition-colors duration-150",
          "select-none",
          variantStyles[variant],
          sizeStyles[size],
          fullWidth && "w-full",
          isDisabled && "pointer-events-none opacity-50",
          className
        )}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-busy={loading}
        {...props}
      >
        {loading && (
          <Loader2
            className="absolute animate-spin"
            size={size === "sm" ? 14 : 16}
            aria-hidden="true"
          />
        )}
        <span
          className={clsx(
            "inline-flex items-center gap-2",
            loading && "invisible"
          )}
        >
          {children}
        </span>
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button };
export type { ButtonProps, ButtonVariant, ButtonSize };
