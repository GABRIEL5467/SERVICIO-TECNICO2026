import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { Database, Download, Upload, AlertTriangle, CheckCircle, Loader2, ShieldCheck, ShieldAlert, BarChart3, CreditCard, PackageCheck, X } from 'lucide-react';

export default function Tools() {
  const { addToast } = useToast();
  const [backupLoading, setBackupLoading] = useState(false);
  const [gdriveStatus, setGdriveStatus] = useState(null);
  const [gdriveLoading, setGdriveLoading] = useState(false);
  const [autorizarLoading, setAutorizarLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditResult, setAuditResult] = useState(null);
  const [discrepanciasPorArea, setDiscrepanciasPorArea] = useState({
    stockSeries: [],
    stockKardex: [],
    iva: [],
    cartera: [],
  });
  const [fixLoading, setFixLoading] = useState(false);
  const [fixResult, setFixResult] = useState(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const handleBackup = async () => {
    setBackupLoading(true);
    try {
      const response = await fetch('http://localhost:8888/api/tools/backup', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Error al crear el respaldo');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = response.headers.get('content-disposition')?.match(/filename="(.+)"/)?.[1] || 'respaldo_base_datos.sql';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      addToast({ title: 'Respaldo creado', description: 'Se ha descargado el archivo de respaldo correctamente', variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo crear el respaldo', variant: 'destructive' });
    } finally {
      setBackupLoading(false);
    }
  };

  const cargarEstadoDrive = async () => {
    try {
      const res = await fetch('http://localhost:8888/api/admin/backup/estado-drive', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      if (res.ok) setGdriveStatus(await res.json());
    } catch { /* ignorar */ }
  };

  const handleCancelarAutorizacion = async () => {
    setAutorizarLoading(true);
    try {
      const res = await fetch('http://localhost:8888/api/admin/backup/cancelar-autorizacion', {
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      const data = await res.json();
      addToast({
        title: data.cancelado ? 'Autorización cancelada' : 'Sin autorización en curso',
        description: data.mensaje || '',
        variant: data.cancelado ? 'success' : 'secondary',
      });
      await cargarEstadoDrive();
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo cancelar', variant: 'destructive' });
    } finally {
      setAutorizarLoading(false);
    }
  };

  const handleSubirDrive = async () => {
    setGdriveLoading(true);
    try {
      const res = await fetch('http://localhost:8888/api/admin/backup/subir-drive', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || 'Error al subir a Google Drive');
      addToast({
        title: 'Respaldo subido a Drive',
        description: data.mensaje || (data.driveFileId ? 'Subido correctamente (ID: ' + data.driveFileId + ')' : ''),
        variant: data.ok ? 'success' : 'destructive',
      });
      await cargarEstadoDrive();
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo subir el respaldo a Google Drive', variant: 'destructive' });
    } finally {
      setGdriveLoading(false);
    }
  };

  const handleAutorizarDrive = async () => {
    setAutorizarLoading(true);
    try {
      const res = await fetch('http://localhost:8888/api/admin/backup/autorizar-drive', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || 'Error al autorizar Google Drive');

      if (data.authorizationUrl) {
        window.open(data.authorizationUrl, '_blank', 'noopener,noreferrer');
      }

      addToast({
        title: 'Autorización iniciada',
        description: 'Se abrió Google en una nueva pestaña. Completa el consentimiento y vuelve aquí.',
        variant: 'secondary',
      });

      for (let i = 0; i < 90; i++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const statusRes = await fetch('http://localhost:8888/api/admin/backup/estado-drive', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        if (!statusRes.ok) continue;
        const status = await statusRes.json();
        setGdriveStatus(status);
        if (status.tokensGuardados) {
          addToast({
            title: 'Google Drive autorizado',
            description: 'Cuenta vinculada correctamente. Los tokens se guardaron en ./config/gdrive-tokens.',
            variant: 'success',
          });
          return;
        }
        if (!status.autorizacionEnCurso) break;
      }

      await cargarEstadoDrive();
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo autorizar Google Drive', variant: 'destructive' });
    } finally {
      setAutorizarLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedFile) {
      addToast({ title: 'Error', description: 'Selecciona un archivo SQL primero', variant: 'destructive' });
      return;
    }

    setRestoreLoading(true);
    try {
      const formData = new FormData();
      formData.append('archivo', selectedFile);

      const response = await fetch('http://localhost:8888/api/tools/restore', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Error al restaurar la base de datos');
      }

      addToast({ title: 'Base de datos restaurada', description: 'El respaldo se ha restaurado correctamente', variant: 'success' });
      setSelectedFile(null);
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo restaurar la base de datos', variant: 'destructive' });
    } finally {
      setRestoreLoading(false);
    }
  };

  const handleAudit = async () => {
    setAuditLoading(true);
    setAuditResult(null);
    try {
      const response = await fetch('http://localhost:8888/api/admin/auditoria-contable', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al ejecutar la auditoría contable');
      }
      const data = await response.json();
      setAuditResult(data);
      
      // Categorizar discrepancias por área
      const categorizadas = {
        stockSeries: [],
        stockKardex: [],
        iva: [],
        cartera: [],
      };
      (data.discrepancias || []).forEach((d) => {
        const lower = d.toLowerCase();
        if (lower.includes('series disponibles')) {
          categorizadas.stockSeries.push(d);
        } else if (lower.includes('ultimo kardex') || lower.includes('stock_nuevo')) {
          categorizadas.stockKardex.push(d);
        } else if (lower.includes('subtotal15') || lower.includes('subtotal0') || lower.includes('valor_iva')) {
          categorizadas.iva.push(d);
        } else {
          categorizadas.cartera.push(d);
        }
      });
      setDiscrepanciasPorArea(categorizadas);
      
      if (data.ok) {
        addToast({ title: 'Auditoría OK', description: data.mensaje, variant: 'success' });
      } else {
        addToast({ title: 'Discrepancias detectadas', description: data.mensaje, variant: 'warning' });
      }
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo ejecutar la auditoría', variant: 'destructive' });
    } finally {
      setAuditLoading(false);
    }
  };

  const handleFixSaldos = async () => {
    setFixLoading(true);
    setFixResult(null);
    try {
      const response = await fetch('http://localhost:8888/api/admin/arreglar-saldos', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });
      if (!response.ok) {
        throw new Error('Error al corregir los saldos');
      }
      const data = await response.json();
      setFixResult(data);
      addToast({ title: 'Saldos corregidos', description: data.mensaje, variant: 'success' });
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudieron corregir los saldos', variant: 'destructive' });
    } finally {
      setFixLoading(false);
    }
  };

  const handleReiniciarDatosPrueba = async () => {
    if (resetConfirmText !== 'REINICIAR PRODUCCION') {
      addToast({ title: 'Error', description: 'Debes escribir exactamente REINICIAR PRODUCCION', variant: 'destructive' });
      return;
    }
    setResetLoading(true);
    try {
      const response = await fetch('http://localhost:8888/api/admin/reiniciar-datos-prueba', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ confirmacionTexto: resetConfirmText }),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'No se pudo reiniciar los datos');
      }
      const data = await response.json();
      addToast({ title: 'Sistema reiniciado', description: data.mensaje || 'Datos de prueba eliminados. Sistema listo para produccion (SOP0001 y 001-001-000000001).', variant: 'success' });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setResetModalOpen(false);
      setResetConfirmText('');
    } catch (err) {
      addToast({ title: 'Error', description: err.message || 'No se pudo reiniciar los datos', variant: 'destructive' });
    } finally {
      setResetLoading(false);
    }
  };

  useEffect(() => {
    cargarEstadoDrive();
  }, []);

  return (
    <div className="min-h-screen bg-[#090d16]">
      <div className="container mx-auto pt-3 px-5 pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <Database className="w-5 h-5 text-slate-900 dark:text-white" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Herramientas del Sistema</h1>
            </div>
            <p className="text-sm text-muted-foreground">Gestiona respaldos y restauracion de la base de datos</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tarjeta de Respaldo */}
          <Card className="border border-slate-200 dark:border-slate-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-blue-900" />
            <CardHeader className="pb-4 border-b border-slate-200 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center">
                  <Database className="w-4 h-4 text-sky-700 dark:text-sky-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">Respaldo de Base de Datos</CardTitle>
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400">Descarga un archivo SQL con todos los datos actuales</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-[#111827] rounded-xl p-6 border border-slate-200 dark:border-slate-800/50">
                  <p className="text-xs text-slate-500 mb-3">El respaldo incluye: usuarios, ordenes, repuestos, proformas y reportes.</p>
                  <Button
                    onClick={handleBackup}
                    disabled={backupLoading}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {backupLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    {backupLoading ? 'Creando respaldo...' : 'Descargar Respaldo SQL'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tarjeta de SincronizaciÃ³n con Google Drive */}
          <Card className="border border-slate-200 dark:border-slate-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-emerald-500 to-emerald-900" />
            <CardHeader className="pb-4 border-b border-slate-200 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">Google Drive (Nube)</CardTitle>
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400">Sube respaldos automáticos a tu carpeta de Drive compartida</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${
                    gdriveStatus?.tokensGuardados
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : gdriveStatus?.credencialesPresentes
                        ? 'bg-amber-500/10 border-amber-500/40 text-amber-300'
                        : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                  }`}
                >
                  {gdriveStatus?.tokensGuardados ? (
                    <>
                      <ShieldCheck className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                      <span>☁️ Google Drive conectado (tokens guardados)</span>
                    </>
                  ) : gdriveStatus?.credencialesPresentes ? (
                    <>
                      <ShieldAlert className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                      <span>⚠️ Archivo OAuth encontrado, falta autorizar la cuenta</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                      <span>⚠️ Falta archivo ./config/gdrive-oauth-client.json</span>
                    </>
                  )}
                </div>
                <div className="bg-[#111827] rounded-xl p-6 border border-slate-200 dark:border-slate-800/50">
                  <p className="text-xs text-slate-500 mb-4">
                    Al ejecutar se generará un respaldo SQL fresco y se subirá a la carpeta de Google Drive configurada ({gdriveStatus?.tokensGuardados ? 'configurado' : gdriveStatus?.credencialesPresentes ? 'pendiente de autorizar' : 'pendiente de credenciales'}).
                  </p>
                  <Button
                    onClick={handleSubirDrive}
                    disabled={gdriveLoading || !gdriveStatus?.tokensGuardados}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {gdriveLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {gdriveLoading ? 'Subiendo a Drive...' : '☁️ Generar y Subir Backup a Google Drive Ahora'}
                  </Button>
                  {gdriveStatus?.credencialesPresentes && !gdriveStatus?.tokensGuardados && (
                    <Button
                      onClick={handleAutorizarDrive}
                      disabled={autorizarLoading}
                      className="w-full py-3 mt-2 bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {autorizarLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Upload className="w-4 h-4" />
                      )}
                      {autorizarLoading ? 'Autorizando...' : '🔑 Vincular / Autorizar Cuenta Google Drive'}
                    </Button>
                  )}
                  {gdriveStatus?.autorizacionEnCurso && !gdriveStatus?.tokensGuardados && (
                    <div className="mt-2 space-y-2">
                      <p className="text-xs text-amber-700 dark:text-amber-400">
                        Hay una autorización en curso. Completa la ventana del navegador o cancélala para reintentar.
                      </p>
                      <Button
                        onClick={handleCancelarAutorizacion}
                        disabled={autorizarLoading}
                        className="w-full bg-slate-700 hover:bg-slate-600 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {autorizarLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <X className="w-4 h-4" />
                        )}
                        {autorizarLoading ? 'Cancelando...' : 'Cancelar autorización anterior'}
                      </Button>
                    </div>
                  )}
                  {!gdriveStatus?.credencialesPresentes && (
                    <p className="mt-3 text-xs text-rose-700 dark:text-rose-400">
                      Coloca el archivo de cliente OAuth en backend/config/gdrive-oauth-client.json y autoriza la cuenta desde el navegador la primera vez.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tarjeta de Restaurar */}
          <Card className="border border-slate-200 dark:border-slate-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 h-1 w-full bg-gradient-to-l from-red-500 to-red-900" />
            <CardHeader className="pb-4 border-b border-slate-200 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-red-500/15 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-rose-700 dark:text-rose-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">Restaurar Base de Datos</CardTitle>
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400">Sube un archivo SQL para restaurar los datos</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-[#111827] rounded-xl p-6 border border-slate-200 dark:border-slate-800/50">
                  <p className="text-xs text-slate-500 mb-4">Selecciona un archivo SQL generado previamente por esta herramienta.</p>
                  <label className="block">
                    <input
                      type="file"
                      accept=".sql"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm text-slate-600 dark:text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-slate-900 dark:text-white hover:file:bg-blue-500 cursor-pointer"
                    />
                  </label>
                  {selectedFile && (
                    <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-500/30 bg-blue-500/10">
                      <Upload className="w-3 h-3 text-sky-700 dark:text-sky-400" />
                      <span className="text-xs text-sky-700 dark:text-sky-400 truncate max-w-[200px]">{selectedFile.name}</span>
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="ml-auto text-rose-700 dark:text-rose-400 hover:text-red-300 transition-colors"
                        title="Eliminar archivo"
                      >
                        <AlertTriangle className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <Button
                    onClick={handleRestore}
                    disabled={restoreLoading || !selectedFile}
                    className="w-full py-3 bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {restoreLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {restoreLoading ? 'Restaurando...' : 'Restaurar Base de Datos'}
                  </Button>
                  <p className="text-[10px] text-slate-500 mt-2">Advertencia: esta operacion sobrescribira todos los datos actuales.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tarjeta de Auditoría Contable */}
          <Card className="border border-slate-200 dark:border-slate-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-emerald-500 to-emerald-900" />
            <CardHeader className="pb-4 border-b border-slate-200 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">Auditoría Contable</CardTitle>
                  <CardDescription className="text-xs text-slate-600 dark:text-slate-400">Verifica cuadre de stock, IVA 15% y cartera</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-[#111827] rounded-xl p-6 border border-slate-200 dark:border-slate-800/50">
                  <p className="text-xs text-slate-500 mb-4">Comprueba: stock vs series disponibles (IMEIs), stock vs último kardex, IVA 15% en facturas y cuadre de abonos en cartera.</p>

                  {/* Botón principal de auditoría */}
                  <Button
                    onClick={handleAudit}
                    disabled={auditLoading}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {auditLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ShieldCheck className="w-4 h-4" />
                    )}
                    {auditLoading ? 'Verificando...' : 'Verificar Cuadre Contable'}
                  </Button>

                  {auditResult && !auditResult.ok && (
                    <Button
                      onClick={handleFixSaldos}
                      disabled={fixLoading}
                      className="w-full py-3 mt-2 bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {fixLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                      {fixLoading ? 'Corrigiendo...' : 'Corregir Saldos Automáticamente'}
                    </Button>
                  )}

                  {/* Tarjetas de estado por área */}
                  {auditResult && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div
                        className={`p-3 rounded-lg border ${
                          discrepanciasPorArea.stockSeries.length === 0
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <PackageCheck className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Stock vs IMEIs</span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400">
                          {discrepanciasPorArea.stockSeries.length === 0
                            ? '✅ Sin discrepancias'
                            : `⚠️ ${discrepanciasPorArea.stockSeries.length} diferencia(s)`}
                        </p>
                      </div>
                      <div
                        className={`p-3 rounded-lg border ${
                          discrepanciasPorArea.stockKardex.length === 0
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <BarChart3 className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Stock vs Kardex</span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400">
                          {discrepanciasPorArea.stockKardex.length === 0
                            ? '✅ Sin discrepancias'
                            : `⚠️ ${discrepanciasPorArea.stockKardex.length} diferencia(s)`}
                        </p>
                      </div>
                      <div
                        className={`p-3 rounded-lg border ${
                          discrepanciasPorArea.iva.length === 0
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <CreditCard className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Cuadre IVA 15%</span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400">
                          {discrepanciasPorArea.iva.length === 0
                            ? '✅ Sin discrepancias'
                            : `⚠️ ${discrepanciasPorArea.iva.length} diferencia(s)`}
                        </p>
                      </div>
                      <div
                        className={`p-3 rounded-lg border ${
                          discrepanciasPorArea.cartera.length === 0
                            ? 'border-emerald-500/30 bg-emerald-500/10'
                            : 'border-rose-500/30 bg-rose-500/10'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <ShieldAlert className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">Cartera / Abonos</span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-400">
                          {discrepanciasPorArea.cartera.length === 0
                            ? '✅ Sin discrepancias'
                            : `⚠️ ${discrepanciasPorArea.cartera.length} diferencia(s)`}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Resultado general */}
                  {auditResult && (
                    <div className={`mt-4 p-3 rounded-lg border ${auditResult.ok ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/30 bg-rose-500/10 text-rose-200'}`}>
                      <div className="flex items-center gap-2 mb-2">
                        {auditResult.ok ? (
                          <CheckCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-400" />
                        )}
                        <span className="text-xs font-bold uppercase">{auditResult.ok ? 'Todo cuadrado' : 'Discrepancias detectadas'}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">{auditResult.mensaje}</p>
                      {!auditResult.ok && (
                        <ul className="text-xs list-disc list-inside space-y-1 text-rose-700 dark:text-rose-400">
                          {auditResult.discrepancias.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  {fixResult && (
                    <div className="mt-4 p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-200">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                        <span className="text-xs font-bold uppercase">Saldos corregidos</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mb-2">{fixResult.mensaje}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
            </Card>
            <Card className="border border-rose-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative lg:col-span-2">
              <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-rose-500 to-rose-900" />
              <CardHeader className="pb-4 border-b border-slate-200 dark:border-slate-800/50">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-rose-500/15 flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4 text-rose-700 dark:text-rose-400" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white tracking-tight">🚀 Puesta a Cero / Limpiar Datos de Prueba</CardTitle>
                    <CardDescription className="text-xs text-slate-600 dark:text-slate-400">Elimina todos los datos de prueba y reinicia las secuencias (SOP0001 y 001-001-000000001). Exclusivo ADMIN.</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="bg-[#111827] rounded-xl p-6 border border-rose-800/50">
                  <p className="text-xs text-rose-700 dark:text-rose-400 mb-4">Advertencia: esta operación borra facturas, proformas, órdenes, kardex, productos, series y clientes (excepto Consumidor Final). Los usuarios y roles NO se tocan. No se puede deshacer.</p>
                  <Button
                    onClick={() => { setResetModalOpen(true); setResetConfirmText(''); }}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center gap-2 transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Limpiar Datos de Prueba
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
        {resetModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 border border-rose-700 rounded-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-rose-700 dark:text-rose-400 mb-2">Confirmar reinicio de datos</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">Escribe exactamente <span className="font-mono font-bold text-rose-700 dark:text-rose-400">REINICIAR PRODUCCION</span> para confirmar. Esta acción es irreversible.</p>
            <input
              type="text"
              value={resetConfirmText}
              onChange={(e) => setResetConfirmText(e.target.value)}
              placeholder="REINICIAR PRODUCCION"
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm mb-4"
            />
            <div className="flex gap-2">
              <Button
                onClick={() => { setResetModalOpen(false); setResetConfirmText(''); }}
                className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleReiniciarDatosPrueba}
                disabled={resetLoading || resetConfirmText !== 'REINICIAR PRODUCCION'}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-500 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {resetLoading ? 'Reiniciando...' : 'Ejecutar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
