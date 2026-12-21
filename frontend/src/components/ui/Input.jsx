import { forwardRef } from 'react';

export const Input = forwardRef(({ className, type, ...props }, ref) => (
  <input
    type={type}
    className={`input-base ${className}`}
    ref={ref}
    {...props}
  />
));
Input.displayName = 'Input';

export const Select = forwardRef(({ className, children, ...props }, ref) => (
  <select
    className={`select-base ${className}`}
    ref={ref}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export const SelectTrigger = forwardRef(({ className, children, ...props }, ref) => (
  <select
    className={`input-base ${className}`}
    ref={ref}
    {...props}
  >
    {children}
  </select>
));
SelectTrigger.displayName = 'SelectTrigger';

export const SelectContent = ({ children, className }) => (
  <div className={`relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-lg state-open:animate-in data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 ${className}`}>
    {children}
  </div>
);

export const SelectItem = ({ className, children, ...props }) => (
  <div className={`relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 ${className}`} {...props}>
    {children}
  </div>
);

export const Label = ({ children, className }) => (
  <label className={`label-base ${className}`}>{children}</label>
);
