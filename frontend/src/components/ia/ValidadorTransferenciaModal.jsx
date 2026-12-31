import { useState, useEffect, useRef, useCallback } from 'react';
import { iaAPI } from '../../services/api';
import { useToast } from '../../components/ui/Toast';
import { Upload, Copy, Camera, AlertTriangle, CheckCircle2, X } from 'lucide-react';

export default function ValidadorTransferenciaModal({ isOpen, onClose, onValidar, montoEsperado }) {
  const { addToast } = useToast();
  const [archivo, setArchivo] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleArchivoCambio = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      addToast({ title: 'Archivo invalido', description: 'Selecciona una imagen (JPG, PNG)', variant: 'destructive' });
      return;
    }
    setArchivo(file);
    const reader = new FileReader();
    reader.onload = (ev) => setVistaPrevia(ev.target.result);
    reader.readAsDataURL(file);
  }, [addToast]);

  const handlePegarPortapapeles = useCallback(async (e) => {
    if (e.key !== 'v' || !(e.ctrlKey || e.metaKey)) return;
    try {
      const clipboard = await navigator.clipboard.read();
      for (const item of clipboard) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            const blob = await item.getType(type);
            const file = new File([blob], 'transferencia.png', { type });
            setArchivo(file);
            const reader = new FileReader();
            reader.onload = (ev) => setVistaPrevia(ev.target.result);
            reader.readAsDataURL(file);
            return;
          }
        }
      }
      addToast({ title: 'Portapapeles', description: 'No se encontro una imagen en el portapapeles', variant: 'warning' });
    } catch (err) {
      addToast({ title: 'Error', description: 'No se pudo leer el portapapeles', variant: 'destructive' });
    }
  }, [addToast]);

  useEffect(() => {
    document.addEventListener('keydown', handlePegarPortapapeles);
    return () => document.removeEventListener('keydown', handlePegarPortapapeles);
  }, [handlePegarPortapapeles]);

  const convertirABase64 = useCallback((file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const dataUrl = reader.result;
        const base64 = dataUrl.split(',')[1];
        const mimeType = file.type;
        resolve({ base64, mimeType });
      };
      reader.onerror = reject;
    });
  }, []);

  const validarTransferencia = useCallback(async () => {
    if (!archivo) {
      addToast({ title: 'Imagen requerida', description: 'Selecciona una imagen del comprobante', variant: 'warning' });
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const { base64, mimeType } = await convertirABase64(archivo);
      const response = await iaAPI.leerTransferencia({
        imagenBase64: base64,
        mimeType,
        montoEsperado,
      });
      const data = response.data;
      setResultado(data);
      const tieneAlertas = data.alertasValidacion && data.alertasValidacion.length > 0;
      if (tieneAlertas) {
        addToast({
          title: 'Transferencia validada con alertas',
          description: data.alertasValidacion.join(' | '),
          variant: 'warning',
        });
      } else {
        addToast({ title: 'Transferencia validada', description: 'Comprobante leido correctamente', variant: 'success' });
      }
      if (onValidar) {
        onValidar(data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Error al validar transferencia';
      setError(msg);
      addToast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setCargando(false);
    }
  }, [archivo, montoEsperado, convertirABase64, addToast, onValidar]);

  const hayAlertaMonto = resultado && resultado.alertasValidacion &&
    resultado.alertasValidacion.some((a) => a.toLowerCase().includes('monto'));

  const hayAlertaFecha = resultado && resultado.alertasValidacion &&
    resultado.alertasValidacion.some((a) => a.toLowerCase().includes('fecha') || a.toLowerCase().includes('hoy'));

  const hayAlertaEdicion = resultado && resultado.alertasValidacion &&
    resultado.alertasValidacion.some((a) => a.toLowerCase().includes('edicion') || a.toLowerCase().includes('recorte') || a.toLowerCase().includes('sospech'));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-2xl mx-4 p-6 max-h-[90vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-4 duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-sky-700 dark:text-sky-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Validador de Transferencia Bancaria</h2>
          </div>
          <button onClick={onClose} className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Sube una captura de pantalla o foto del comprobante de transferencia. El sistema leera
          el banco, numero de comprobante, monto y fecha. Puedes pegar desde el portapapeles con Ctrl+V.
        </p>

        {/* Area de subida */}
        <div className="border-2 border-dashed border-slate-600 rounded-xl p-6 text-center hover:border-blue-500 transition-colors cursor-pointer group relative mb-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/jpg"
            onChange={handleArchivoCambio}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 text-slate-800 dark:text-slate-100"
          />
          <div className="flex flex-col items-center gap-3">
            <Camera className="w-10 h-10 text-slate-600 dark:text-slate-400 group-hover:text-blue-400 transition-colors" />
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300 group-hover:text-blue-300">
              {archivo ? archivo.name : 'Seleccionar imagen del comprobante'}
            </span>
            <span className="text-xs text-slate-500">JPG, PNG • Max 5MB</span>
          </div>
        </div>

        {vistaPrevia && (
          <div className="mb-6 relative">
            <img src={vistaPrevia} alt="Comprobante" className="w-full max-h-64 object-cover rounded-lg border border-slate-200 dark:border-slate-700" />
            <button
              onClick={() => { setArchivo(null); setVistaPrevia(null); }}
              className="absolute -top-3 -right-3 bg-red-600 text-white rounded-full p-1.5 hover:bg-red-500 transition-colors"
              title="Remover imagen"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Boton pegar portapapeles */}
        <button
          onClick={(e) => {
            e.preventDefault();
            navigator.clipboard.read && handlePegarPortapapeles(new KeyboardEvent('keydown', { key: 'v', ctrlKey: true }));
          }}
          disabled={!navigator.clipboard}
          className="flex items-center gap-2 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border border-slate-600 rounded-lg hover:bg-slate-700 hover:text-slate-900 dark:text-white transition-colors disabled:opacity-50"
          title="Pegar imagen desde portapapeles (Ctrl+V)"
        >
          <Copy className="w-4 h-4" />
          Pegar desde portapapeles (Ctrl+V)
        </button>

        {/* Boton validar */}
        <button
          onClick={validarTransferencia}
          disabled={cargando || !archivo}
          className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-colors flex items-center justify-center gap-2 ${
            cargando || !archivo
              ? 'bg-slate-600 text-slate-600 dark:text-slate-300 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500'
          }`}
        >
          {cargando ? (
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <Upload className="w-4 h-4" />
          )}
          {cargando ? 'Analizando comprobante...' : 'Validar Transferencia con IA'}
        </button>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Resultado */}
        {resultado && (
          <div className="mt-6 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-100/50 dark:bg-slate-800/50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Resultado de validacion</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase font-medium">Banco Origen</p>
                <p className="text-sm text-slate-900 dark:text-white">{resultado.bancoOrigen || '-'}</p>
              </div>
              <div className="bg-white dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase font-medium">Numero Comprobante</p>
                <p className="text-sm text-slate-900 dark:text-white break-all">{resultado.numeroComprobante || '-'}</p>
              </div>
              <div className="bg-white dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase font-medium">Monto Transferido</p>
                <p className={`text-sm font-bold ${hayAlertaMonto ? 'text-red-400' : 'text-emerald-400'}`}>
                  ${resultado.montoTransferido?.toFixed(2) || '-'}
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase font-medium">Fecha / Hora</p>
                <p className="text-sm text-slate-900 dark:text-white break-all">{resultado.fechaHoraComprobante || '-'}</p>
              </div>
            </div>

            {resultado.beneficiarioDetectado && (
              <div className="mt-3 bg-white dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700/50">
                <p className="text-xs text-slate-500 uppercase font-medium">Beneficiario Detectado</p>
                <p className="text-sm text-slate-900 dark:text-white break-all">{resultado.beneficiarioDetectado}</p>
              </div>
            )}

            {(resultado.alertasValidacion && resultado.alertasValidacion.length > 0) && (
              <div className="mt-3 p-3 rounded-lg border border-amber-500/30 bg-amber-500/10">
                <div className="flex items-start gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 mt-0.5" />
                  <p className="text-sm font-medium text-amber-200">Alertas de validacion</p>
                </div>
                <ul className="list-disc list-inside text-xs text-amber-100 space-y-1">
                  {resultado.alertasValidacion.map((alerta, i) => (
                    <li key={i}>{alerta}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700/50 flex items-center justify-between">
          <button
            onClick={() => { setArchivo(null); setVistaPrevia(null); setResultado(null); setError(null); }}
            className="px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:text-white transition-colors"
          >
            Limpiar
          </button>
          <button
            onClick={() => {
              if (resultado && onValidar) {
                onValidar(resultado);
              }
              onClose();
            }}
            disabled={!resultado}
            className={`px-4 py-2 text-sm font-medium transition-colors rounded-lg ${
              resultado
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-slate-600 text-slate-600 dark:text-slate-400 cursor-not-allowed'
            }`}
          >
            {resultado ? 'Aplicar al pago' : 'Sin resultado'}
          </button>
        </div>
      </div>
    </div>
  );
}
