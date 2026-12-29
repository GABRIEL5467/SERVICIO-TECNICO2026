import { useState, useCallback } from 'react';
import { Bot, Loader2, Copy, Share2, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button, Label, Card, CardHeader, CardTitle, CardDescription, CardContent, Badge } from '../../components/ui';
import { useToast } from '../../components/ui/Toast';
import { iaAPI } from '../../services/api';

export default function DiagnosticoIA({ ordenSeleccionada, onDiagnosticoGenerado }) {
  const [notasTecnico, setNotasTecnico] = useState('');
  const [diagnosticoFormal, setDiagnosticoFormal] = useState('');
  const [mensajeWhatsapp, setMensajeWhatsapp] = useState('');
  const [guiaTecnico, setGuiaTecnico] = useState('');
  const [repuestosSugeridos, setRepuestosSugeridos] = useState([]);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState(null);
  const { addToast } = useToast();

  const equipo = ordenSeleccionada
    ? [ordenSeleccionada.equipoTipo, ordenSeleccionada.equipoMarca, ordenSeleccionada.equipoModelo].filter(Boolean).join(' ')
    : '';

  const handleGenerar = useCallback(async () => {
    if (!ordenSeleccionada) {
      addToast({ title: 'Sin orden', description: 'Selecciona una orden primero', variant: 'destructive' });
      return;
    }
    setProcesando(true);
    setError(null);
    try {
      const response = await iaAPI.analizarOrden({
        equipo: equipo || 'No especificado',
        fallaReportada: ordenSeleccionada.descripcion || 'No reportada',
        observacionesRecepcion: ordenSeleccionada.observaciones || '-',
        notasTecnico: notasTecnico || '',
      });
      const data = response.data;
      setDiagnosticoFormal(data.diagnosticoFormal || '');
      setMensajeWhatsapp(data.mensajeWhatsapp || '');
      setGuiaTecnico(data.guiaTecnico || '');
      setRepuestosSugeridos(data.repuestosSugeridos || []);
      setProcesando(false);
      addToast({ title: 'Diagnostico generado', description: 'Informe de IA listo para la proforma', variant: 'success' });
      if (onDiagnosticoGenerado) {
        onDiagnosticoGenerado(data);
      }
    } catch (err) {
      setProcesando(false);
      const msg = err.response?.data?.message || err.message || 'Error al generar el diagnostico';
      setError(msg);
      addToast({ title: 'Error IA', description: msg, variant: 'destructive' });
    }
  }, [ordenSeleccionada, equipo, notasTecnico, addToast, onDiagnosticoGenerado]);

  const copiarMensaje = () => {
    if (!mensajeWhatsapp) return;
    navigator.clipboard.writeText(mensajeWhatsapp).then(() => {
      addToast({ title: 'Copiado', description: 'Mensaje de WhatsApp copiado al portapapeles', variant: 'success' });
    });
  };

  const enviarWhatsApp = (telefono) => {
    if (!telefono) {
      addToast({ title: 'Sin telefono', description: 'El cliente no tiene numero de telefono', variant: 'destructive' });
      return;
    }
    if (!mensajeWhatsapp) return;
    const telefonoLimpio = telefono.replace(/\s|-|\(|\)|/g, '');
    window.open(`https://wa.me/${telefonoLimpio}?text=${encodeURIComponent(mensajeWhatsapp)}`, '_blank');
  };

  return (
    <Card className="border-l-4 border-l-emerald-500 border bg-white dark:bg-slate-900 shadow-sm">
      <CardHeader className="flex flex-row items-center space-y-0 pb-3">
        <CardTitle className="text-sm font-semibold">
          <Bot className="w-4 h-4 mr-2" /> Diagnostico IA (Jefe de Taller)
        </CardTitle>
        <CardDescription className="text-[10px] text-muted-foreground">
          Genera informe tecnico, mensaje de WhatsApp y guia de reparacion
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Notas rapidas del tecnico</Label>
            <textarea
              value={notasTecnico}
              onChange={(e) => setNotasTecnico(e.target.value)}
              rows={3}
              className="input-base border-border dark:border-slate-700 bg-background dark:bg-slate-950 rounded-lg w-full text-sm focus:ring-2 focus:ring-primary"
              placeholder="Observaciones adicionales del tecnico..."
            />
          </div>

          <Button
            onClick={handleGenerar}
            disabled={procesando || !ordenSeleccionada}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg"
          >
            {procesando ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generando informe con IA...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4" />
                <span>Generar diagnostico con IA</span>
              </div>
            )}
          </Button>

          {error && (
            <div className="p-3 rounded-lg border border-rose-500/50 bg-rose-900/20 text-rose-400 text-xs">
              <AlertTriangle className="w-3 h-3 mr-1" /> {error}
            </div>
          )}

          {(diagnosticoFormal || mensajeWhatsapp || guiaTecnico) && (
            <div className="space-y-4 pt-4 border-t border-border/50">
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Diagnostico Formal (Proforma)</Label>
                <textarea
                  value={diagnosticoFormal}
                  onChange={(e) => setDiagnosticoFormal(e.target.value)}
                  rows={4}
                  className="input-base border-border dark:border-slate-700 bg-background dark:bg-slate-950 rounded-lg w-full text-sm focus:ring-2 focus:ring-emerald-500"
                  placeholder="El diagnostico generado aparecera aqui..."
                />
                <p className="text-[10px] text-muted-foreground">Editable: puedes ajustar el texto antes de incluirlo en la proforma.</p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="w-3 h-3 mr-1" /> Guia Tecnica
                  </Label>
                </div>
                <div className="p-3 rounded-lg border border-amber-200/50 bg-amber-50 dark:bg-amber-900/20 text-amber-900 dark:text-amber-100 text-sm whitespace-pre-line">
                  {guiaTecnico || 'Sin guia tecnica generada'}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Repuestos Sugeridos</Label>
                <div className="flex flex-wrap gap-2">
                  {repuestosSugeridos.length > 0 ? (
                    repuestosSugeridos.map((r, i) => (
                      <Badge key={i} variant="secondary" className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50">
                        {r}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground italic">Sin repuestos sugeridos</span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-xs font-semibold text-blue-600 dark:text-blue-400">Mensaje WhatsApp</Label>
                <textarea
                  value={mensajeWhatsapp}
                  readOnly
                  rows={3}
                  className="input-base border-border dark:border-slate-700 bg-muted dark:bg-slate-800 rounded-lg w-full text-sm"
                  placeholder="El mensaje de WhatsApp aparecera aqui..."
                />
                <div className="flex items-center gap-2">
                  <Button
                    onClick={copiarMensaje}
                    size="sm"
                    variant="outline"
                    className="text-xs"
                  >
                    <Copy className="w-3 h-3 mr-1" /> Copiar mensaje
                  </Button>
                  {ordenSeleccionada?.clienteTelefono && (
                    <Button
                      onClick={() => enviarWhatsApp(ordenSeleccionada.clienteTelefono)}
                      size="sm"
                      className="text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      <Share2 className="w-3 h-3 mr-1" /> Enviar WhatsApp
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
