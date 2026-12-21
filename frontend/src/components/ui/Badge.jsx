export const Badge = ({ variant = 'default', className, children, ...props }) => {
  const variants = {
    default: 'badge-base border-transparent bg-muted text-muted-foreground hover:bg-muted/80',
    secondary: 'badge-base border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive: 'badge-base border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
    outline: 'badge-base text-foreground',
    success: 'badge-base border-emerald-100 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80',
    warning: 'badge-base border-amber-100 bg-amber-50 text-amber-700 hover:bg-amber-100/80',
    brand: 'badge-base border-brand-100 bg-brand-50 text-brand-700 hover:bg-brand-100/80',
  };
  return (
    <span
      className={`badge-base ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
};
