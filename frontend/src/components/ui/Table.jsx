export const TableContainer = ({ children, className }) => (
  <div className={`rounded-xl border border-input bg-card text-card-foreground shadow-sm ${className}`}>
    {children}
  </div>
);

export const Table = ({ children, className }) => (
  <table className={`w-full text-sm ${className}`}>{children}</table>
);

export const Thead = ({ children }) => <thead>{children}</thead>;
export const Tbody = ({ children }) => <tbody>{children}</tbody>;

export const Tr = ({ children, className }) => (
  <tr className={`border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted ${className}`}>{children}</tr>
);

export const Th = ({ children, className }) => (
  <th className={`px-4 py-3 font-medium text-muted-foreground text-left text-xs tracking-wider ${className}`}>{children}</th>
);

export const Td = ({ children, className }) => (
  <td className={`px-4 py-3 text-foreground ${className}`}>{children}</td>
);

export const Caption = ({ children, className }) => (
  <caption className={`mt-4 text-sm text-muted-foreground ${className}`}>{children}</caption>
);
