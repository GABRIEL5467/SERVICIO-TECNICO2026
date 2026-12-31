import { useState, useCallback } from 'react';
import { Camera, FileText, Image as ImageIcon, AlertCircle, Loader2, Copy, CheckCircle, X } from 'lucide-react';
import { Button, Input, Label, Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '../../components/ui';
import { useToast } from '../../components/ui/Toast';
import { iaAPI } from '../../services/api';

const MAX_WIDTH = 1024;
const JPEG_QUALITY = 0.85;

function comprimirImagen(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = (height * MAX_WIDTH) / width;
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = file.type || 'image/jpeg';
        const base64 = canvas.toDataURL(mimeType, JPEG_QUALITY);
        const base64Data = base64.split(',')[1];
        resolve({ base64: base64Data, mimeType });
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
  });
}

export default function EscanerEtiquetaIA({ onResultado }) {
  const [imagen, setImagen] = useState(null);
  const [vistaPrevia, setVistaPrevia] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);
  const { addToast } = useToast();

  const handleArchivoCambio = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Selecciona un archivo de imagen valido');
      addToast({ title: 'Archivo invalido', description: 'Selecciona solo imagenes', variant: 'destructive' });
      return;
    }
    setError(null);
    setImagen(file);
    setVistaPrevia(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleEnviar = useCallback(async () => {
    if (!imagen) {
      addToast({ title: 'Sin imagen', description: 'Selecciona o captura una foto primero', variant: 'destructive' });
      return;
    }
    setProcesando(true);
    setError(null);
    try {
      const { base64, mimeType } = await comprimirImagen(imagen);
      const response = await iaAPI.leerEtiqueta({ imagenBase64: base64, mimeType });
      const data = response.data;
      onResultado(data);
      setProcesando(false);
      addToast({ title: 'Etiqueta leída', description: 'Datos extraidos correctamente', variant: 'success' });
    } catch (err) {
      setProcesando(false);
      const msg = err.response?.data?.message || err.message || 'Error al leer la etiqueta';
      setError(msg);
      addToast({ title: 'Error IA', description: msg, variant: 'destructive' });
    }
  }, [imagen, onResultado, addToast]);

  const handleCapturar = (e) => {
    const input = e.target;
    input.click();
  };

  return (
    <Card className="border-l-4 border-l-blue-500 border bg-white dark:bg-slate-900 shadow-sm">
      <CardHeader className="flex flex-row items-center space-y-0 pb-3">
        <CardTitle className="text-sm font-semibold">
          <ImageIcon className="w-4 h-4 mr-2" /> Escaner de Etiqueta IA
        </CardTitle>
        <CardDescription className="text-[10px] text-muted-foreground">
          Extrae tipo, marca, modelo y numero de serie desde la foto
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-input rounded-lg bg-muted/50 hover:bg-muted/10 transition-colors cursor-pointer group relative">
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 text-slate-800 dark:text-slate-100"
              onChange={handleArchivoCambio}
            />
            <Camera className="w-10 h-10 text-primary group-hover:text-blue-600 transition-colors" />
            <p className="mt-2 text-xs text-muted-foreground">Seleccionar o capturar foto</p>
          </div>

          {vistaPrevia && (
            <div className="flex flex-col items-center gap-2">
              <img src={vistaPrevia} alt="Vista previa" className="w-32 h-32 object-cover rounded-lg border border-input shadow-sm" />
              <Button variant="outline" size="sm" onClick={() => { setVistaPrevia(null); setImagen(null); setError(null); }}>
                <X className="w-3 h-3" /> Cambiar imagen
              </Button>
            </div>
          )}

          <Button
            onClick={handleEnviar}
            disabled={procesando || !imagen}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg"
          >
            {procesando ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Procesando con IA...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>Leer etiqueta con IA</span>
              </div>
            )}
          </Button>

          {error && (
            <div className="p-3 rounded-lg border border-rose-500/50 bg-rose-900/20 text-rose-400 text-xs">
              <AlertCircle className="w-3 h-3 mr-1" /> {error}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
