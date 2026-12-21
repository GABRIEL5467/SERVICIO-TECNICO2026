import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const Button = ({ children, variant = 'default', size = 'default', disabled, className, onClick, ...props }) => {
  const variants = {
    default: 'btn-primary',
    secondary: 'btn-secondary',
    destructive: 'btn-danger',
    ghost: 'btn-ghost',
    outline: 'btn-secondary',
  };
  const sizes = {
    sm: 'h-9 px-3 text-xs',
    default: 'h-10 px-4 py-2',
    lg: 'h-11 px-8 text-sm',
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(variants[variant], sizes[size], className)}
      {...props}
    >
      {children}
    </button>
  );
};
