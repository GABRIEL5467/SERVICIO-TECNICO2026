import { useState, useEffect } from 'react';

export const Modal = ({ isOpen, onClose, title, description, children, className, size = 'md' }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (isOpen) setMounted(true);
    else setMounted(false);
  }, [isOpen]);

  if (!mounted && !isOpen) return null;

  const sizes = {
    sm: 'max-w-sm',
    md: 'max-w-lg',
    lg: 'max-w-xl',
    xl: 'max-w-3xl',
    full: 'max-w-[90vw]',
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center ${isOpen ? '' : 'hidden'}`}
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm transition-opacity" />
      <div
        className={`relative rounded-lg border bg-card text-card-foreground shadow-lg w-full ${sizes[size]} mx-4 max-h-[90vh] flex flex-col scale-in duration-300 ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex flex-col space-y-1.5 p-6 border-b border-border/50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                {title.charAt(0)}
              </div>
              <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
            </div>
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
            <button
              onClick={onClose}
              className="absolute right-2 top-2 ml-auto p-1 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <span className="sr-only">Cerrar</span>
              ✕
            </button>
          </div>
        )}
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};
