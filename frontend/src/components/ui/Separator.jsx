export const Separator = ({ className, orientation = 'horizontal', decorative = false }) => (
  <div
    role="separator"
    aria-orientation={orientation}
    className={`shrink-0 border-border ${orientation === 'horizontal' ? 'h-[1px] w-full' : 'h-full w-[1px]'} ${className}`}
  />
);

export const ScrollArea = ({ children, className }) => (
  <div className={`overflow-y-auto ${className}`}>{children}</div>
);
