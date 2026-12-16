export function buttonStyles({ variant = "primary", size = "md", className = "" }: { variant?: "primary" | "outline" | "ghost" | "danger"; size?: "sm" | "md"; className?: string } = {}) {
  const base = "brand-button min-h-11 max-w-full whitespace-normal break-words text-center leading-snug inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  return `${base} ${sizes[size]} brand-button--${variant} ${className}`;
}
