// Shared UI components and utilities for Spized India
import { cloneElement, isValidElement } from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type ButtonVariant = "primary" | "secondary" | "ghost" | "navy" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  /** Render the single child element (e.g. a Next <Link>) with button styles instead of a <button>. */
  asChild?: boolean;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  asChild = false,
  className,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 font-semibold rounded-xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/60 focus-visible:ring-offset-2 disabled:opacity-60 disabled:pointer-events-none";

  const variants: Record<ButtonVariant, string> = {
    primary:
      "bg-lime text-navy hover:brightness-110 hover:shadow-lg hover:shadow-lime/30 active:scale-[0.98]",
    secondary:
      "border-2 border-navy text-navy bg-white hover:bg-navy hover:text-lime active:scale-[0.98]",
    navy: "bg-navy text-white hover:bg-navy/90 hover:shadow-lg hover:shadow-navy/30 active:scale-[0.98]",
    ghost:
      "bg-transparent text-charcoal hover:bg-grey active:scale-[0.98]",
    danger: "bg-red-600 text-white hover:bg-red-700 active:scale-[0.98]",
  };

  const sizes: Record<ButtonSize, string> = {
    sm: "text-xs px-3 py-1.5 gap-1.5",
    md: "text-sm px-5 py-2.5 gap-2",
    lg: "text-base px-6 py-3 gap-2",
  };

  const classes = cn(base, variants[variant], sizes[size], fullWidth && "w-full", className);

  if (asChild && isValidElement(children)) {
    const child = children as React.ReactElement<{
      className?: string;
      children?: React.ReactNode;
    }>;
    return cloneElement(child, {
      className: cn(classes, child.props.className),
      children: [leftIcon, child.props.children, rightIcon],
    });
  }

  return (
    <button
      className={classes}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <svg
          className="animate-spin h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : (
        leftIcon
      )}
      {children}
      {rightIcon}
    </button>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  rightIcon,
  fullWidth,
  className,
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-charcoal"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-steel">
            {leftIcon}
          </div>
        )}
        <input
          id={inputId}
          className={cn(
            "w-full rounded-xl border border-grey/70 bg-white px-4 py-2.5 text-sm text-charcoal placeholder:text-steel transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lime/60 focus:ring-offset-2 focus:border-navy",
            fullWidth && "w-full",
            leftIcon && "pl-10",
            rightIcon && "pr-10",
            error && "border-red-500 focus:ring-red-500/60",
            className
          )}
          {...props}
        />
        {rightIcon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-steel">
            {rightIcon}
          </div>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-steel">{hint}</p>}
    </div>
  );
}

interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  className,
  id,
  ...props
}: TextareaProps) {
  const textareaId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={textareaId}
          className="mb-1.5 block text-sm font-medium text-charcoal"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        className={cn(
          "w-full rounded-xl border border-grey/70 bg-white px-4 py-3 text-sm text-charcoal placeholder:text-steel transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lime/60 focus:ring-offset-2 focus:border-navy resize-y",
          error && "border-red-500 focus:ring-red-500/60",
          className
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-steel">{hint}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: Array<{ value: string; label: string }>;
}

export function Select({
  label,
  error,
  options,
  className,
  id,
  ...props
}: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-sm font-medium text-charcoal"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn(
          "w-full rounded-xl border border-grey/70 bg-white px-4 py-2.5 text-sm text-charcoal transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lime/60 focus:ring-offset-2 focus:border-navy",
          error && "border-red-500",
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function Checkbox({ label, className, id, ...props }: CheckboxProps) {
  const inputId = id || label.toLowerCase().replace(/\s+/g, "-");
  return (
    <label
      htmlFor={inputId}
      className={cn(
        "inline-flex items-center gap-2 cursor-pointer text-sm text-charcoal select-none",
        className
      )}
    >
      <input
        type="checkbox"
        id={inputId}
        className="h-4 w-4 rounded border-grey/70 text-lime focus:ring-lime/60"
        {...props}
      />
      {label}
    </label>
  );
}

interface TableProps {
  children: React.ReactNode;
  className?: string;
}

interface TableRowProps {
  children: React.ReactNode;
  className?: string;
}

function Table({ children, className }: TableProps) {
  return <div className={cn("overflow-x-auto", className)}>{children}</div>;
}

function TableRow({ children, className }: TableRowProps) {
  return <div className={cn("border-b border-grey/10", className)}>{children}</div>;
}

function TableHeader({ children, className }: TableRowProps) {
  return (
    <div className={cn("px-4 py-3 text-xs font-semibold text-navy uppercase tracking-wider bg-grey/5", className)}>
      {children}
    </div>
  );
}

function TableCell({ children, className }: TableRowProps) {
  return <div className={cn("px-4 py-3", className)}>{children}</div>;
}

Table.Row = TableRow;
Table.Header = TableHeader;
Table.Cell = TableCell;

export { Table };

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function Card({ children, className, hover = false, onClick }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-grey/60 bg-white shadow-sm",
        hover && "transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
        onClick && "cursor-pointer",
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

interface BadgeProps {
  children: React.ReactNode;
  variant?: "lime" | "navy" | "grey" | "outline";
  className?: string;
}

export function Badge({ children, variant = "lime", className }: BadgeProps) {
  const variants: Record<string, string> = {
    lime: "bg-lime text-navy",
    navy: "bg-navy text-white",
    grey: "bg-grey text-charcoal",
    outline: "border border-navy/20 text-navy bg-transparent",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

interface AlertProps {
  children: React.ReactNode;
  variant?: "info" | "success" | "warning" | "error";
  className?: string;
  title?: string;
}

export function Alert({
  children,
  variant = "info",
  className,
  title,
}: AlertProps) {
  const variants: Record<string, string> = {
    info: "bg-navy/5 border-l-4 border-navy text-charcoal",
    success: "bg-green-50 border-l-4 border-green-600 text-green-900",
    warning: "bg-amber-50 border-l-4 border-amber-500 text-amber-900",
    error: "bg-red-50 border-l-4 border-red-500 text-red-900",
  };
  return (
    <div
      className={cn(
        "rounded-xl border border-grey/60 p-4 text-sm",
        variants[variant],
        className
      )}
    >
      {title && (
        <p className="font-semibold mb-1">{title}</p>
      )}
      {children}
    </div>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-12 text-center", className)}>
      {icon && (
        <div className="text-navy/30">
          {icon}
        </div>
      )}
      <div className="text-center">
        <p className="text-lg font-semibold text-navy">{title}</p>
        {description && (
          <p className="mt-1 text-sm text-steel">{description}</p>
        )}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-grey/20",
        className
      )}
    />
  );
}

export function LoadingSpinner({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };
  return (
    <svg
      className={cn("animate-spin text-lime", sizes[size])}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

// Pagination helper
export function formatPrice(amountInRupees: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amountInRupees);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat("en-IN").format(num);
}
