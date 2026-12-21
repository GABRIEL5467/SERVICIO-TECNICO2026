import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, Button } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { Database, Download, Upload, AlertTriangle, CheckCircle, Loader2 } from 'lucide-react';

export default function Tools() {
  const { addToast } = useToast();
  const [backupLoading, setBackupLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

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

  return (
    <div className="min-h-screen bg-[#090d16]">
      <div className="container mx-auto px-4 pt-16 pb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg">
                <Database className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">Herramientas del Sistema</h1>
            </div>
            <p className="text-sm text-muted-foreground">Gestiona respaldos y restauracion de la base de datos</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tarjeta de Respaldo */}
          <Card className="border border-slate-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative">
            <div className="absolute top-0 left-0 h-1 w-full bg-gradient-to-r from-blue-500 to-blue-900" />
            <CardHeader className="pb-4 border-b border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 flex items-center justify-center">
                  <Database className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-200 tracking-tight">Respaldo de Base de Datos</CardTitle>
                  <CardDescription className="text-xs text-slate-400">Descarga un archivo SQL con todos los datos actuales</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-[#111827] rounded-xl p-6 border border-slate-800/50">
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

          {/* Tarjeta de Restaurar */}
          <Card className="border border-slate-800/80 bg-[#0f172a] rounded-2xl shadow-sm overflow-hidden relative">
            <div className="absolute top-0 right-0 h-1 w-full bg-gradient-to-l from-red-500 to-red-900" />
            <CardHeader className="pb-4 border-b border-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-red-500/15 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-red-400" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-200 tracking-tight">Restaurar Base de Datos</CardTitle>
                  <CardDescription className="text-xs text-slate-400">Sube un archivo SQL para restaurar los datos</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="bg-[#111827] rounded-xl p-6 border border-slate-800/50">
                  <p className="text-xs text-slate-500 mb-4">Selecciona un archivo SQL generado previamente por esta herramienta.</p>
                  <label className="block">
                    <input
                      type="file"
                      accept=".sql"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="block w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                    />
                  </label>
                  {selectedFile && (
                    <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg border border-blue-500/30 bg-blue-500/10">
                      <Upload className="w-3 h-3 text-blue-400" />
                      <span className="text-xs text-blue-300 truncate max-w-[200px]">{selectedFile.name}</span>
                      <button
                        onClick={() => setSelectedFile(null)}
                        className="ml-auto text-red-400 hover:text-red-300 transition-colors"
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
        </div>
      </div>
    </div>
  );
}
