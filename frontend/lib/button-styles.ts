export function buttonStyles({ variant = "primary", size = "md", className = "" }: { variant?: "primary" | "outline" | "ghost" | "danger"; size?: "sm" | "md"; className?: string } = {}) {
  const base = "brand-button min-h-11 max-w-full whitespace-normal break-words text-center leading-snug inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants = {
    primary: "brand-button--primary",
    outline: "brand-button--outline",
    ghost: "brand-button--ghost",
    danger: "brand-button--danger",
  };
  return `${base} ${sizes[size]} ${variants[variant]} ${className}`;
}
