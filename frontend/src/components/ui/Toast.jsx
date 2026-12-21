import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback(({ title, description, variant = 'default', duration = 4000 }) => {
    const id = Math.random().toString(36).substr(2, 9);
    const toast = { id, title, description, variant };
    setToasts((prev) => [...prev, toast]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
    return id;
  }, []);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const variantStyles = {
    default: 'border-border bg-muted text-foreground',
    success: 'border-emerald-100 bg-emerald-50 text-emerald-700',
    warning: 'border-amber-100 bg-amber-50 text-amber-700',
    destructive: 'border-destructive/20 bg-destructive text-destructive-foreground',
    info: 'border-brand-100 bg-brand-50 text-brand-700',
  };

  const variantIcons = {
    default: 'i',
    success: '✓',
    warning: '!',
    destructive: '✕',
    info: 'i',
  };

  return (
    <ToastContext.Provider value={{ addToast, dismiss, toasts }}>
      {children}
      <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto w-full max-w-sm rounded-lg border bg-background p-4 shadow-lg ${variantStyles[toast.variant] || variantStyles.default} slide-in-from-top-1`}
          >
            <div className="p-4 flex items-start gap-3">
              <div className="h-4 w-4 shrink-0 rounded-full border border-current text-current flex items-center justify-center text-[10px] font-bold mt-0.5">
                {variantIcons[toast.variant] || variantIcons.default}
              </div>
              <div className="flex-1">
                <div className="text-sm font-semibold">{toast.title}</div>
                {toast.description && (
                  <p className="text-xs opacity-80 mt-0.5">{toast.description}</p>
                )}
              </div>
              <button
                onClick={() => dismiss(toast.id)}
                className="shrink-0 opacity-50 hover:opacity-100 transition-opacity p-1"
              >
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
