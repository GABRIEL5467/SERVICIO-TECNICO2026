import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

export default function PdfViewerModal({ open, blob, nombreArchivo, onClose }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!open || !blob) {
      setUrl(null);
      return;
    }
    const objUrl = URL.createObjectURL(blob);
    setUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [open, blob]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const descargar = () => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo || 'proforma.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 sm:p-4">
      <div className="flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl sm:h-[90vh] sm:max-w-5xl sm:rounded-xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-slate-800">{nombreArchivo || 'Proforma'}</p>
            {url && (
              <button
                type="button"
                onClick={descargar}
                className="rounded-lg p-2 text-primary hover:bg-primary/5 hover:text-primary transition-colors"
                title="Descargar PDF"
              >
                <Download className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            title="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-hidden bg-white">
          {url ? (
            <iframe
              key={url}
              src={url}
              title="Vista previa de la proforma"
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-500">Cargando PDF...</div>
          )}
        </div>
      </div>
    </div>
  );
}