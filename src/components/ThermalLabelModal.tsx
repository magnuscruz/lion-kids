import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertTriangle, Bluetooth, Copy, Check, Printer, X, Download } from 'lucide-react';
import { Checkin, Child, Room } from '../types';
import { generateZPL } from '../utils/thermalPrint';
import { useI18n } from '../i18n/I18nContext';

interface ThermalLabelModalProps {
  child: Child;
  room: Room;
  checkin: Checkin;
  churchName: string;
  onClose: () => void;
}

export function ThermalLabelModal({
  child,
  room,
  checkin,
  churchName,
  onClose,
}: ThermalLabelModalProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const [btStatus, setBtStatus] = useState<string | null>(null);
  const zpl = generateZPL(child, room, checkin, churchName);

  const handleCopyZPL = async () => {
    await navigator.clipboard.writeText(zpl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadZPL = () => {
    const blob = new Blob([zpl], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `etiqueta-${checkin.codigo_seguranca}-${child.nome.toLowerCase().replace(/\s+/g, '-')}.zpl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBluetoothPrint = async () => {
    type BtChar = {
      properties?: { write?: boolean; writeWithoutResponse?: boolean };
      writeValue?: (data: BufferSource) => Promise<void>;
      writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
    };
    type BtService = { getCharacteristics: () => Promise<BtChar[]> };
    type BtServer = { getPrimaryServices: () => Promise<BtService[]>; disconnect?: () => void };
    const nav = navigator as Navigator & {
      bluetooth?: {
        requestDevice: (opts: { acceptAllDevices: boolean; optionalServices?: string[] }) => Promise<{
          name?: string;
          gatt?: { connect: () => Promise<BtServer> };
        }>;
      };
    };

    if (!nav.bluetooth) {
      setBtStatus('Web Bluetooth disponível apenas no Chrome/Edge/Android (HTTPS). Use Imprimir ou ZPL.');
      return;
    }

    const THERMAL_SERVICES = [
      '000018f0-0000-1000-8000-00805f9b34fb',
      'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455',
    ];

    try {
      setBtStatus('Procurando impressora térmica Bluetooth...');
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: THERMAL_SERVICES,
      });

      if (!device.gatt) {
        setBtStatus('Dispositivo não suporta GATT. Use Imprimir ou Baixar ZPL.');
        return;
      }

      setBtStatus(`Conectando a ${device.name || 'Impressora'}...`);
      const server = await device.gatt.connect();
      const services = await server.getPrimaryServices();

      let writableChar: BtChar | null = null;
      for (const svc of services) {
        const chars = await svc.getCharacteristics();
        const found = chars.find(
          (c) => c.properties?.writeWithoutResponse || c.properties?.write
        );
        if (found) {
          writableChar = found;
          break;
        }
      }

      if (!writableChar) {
        server.disconnect?.();
        setBtStatus('Nenhuma característica de escrita GATT encontrada na impressora. Use Baixar ZPL.');
        return;
      }

      const bytes = new TextEncoder().encode(zpl + '\n');
      const CHUNK_SIZE = 180;
      for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
        const chunk = bytes.slice(offset, offset + CHUNK_SIZE);
        if (writableChar.writeValueWithoutResponse && writableChar.properties?.writeWithoutResponse) {
          await writableChar.writeValueWithoutResponse(chunk);
        } else if (writableChar.writeValue) {
          await writableChar.writeValue(chunk);
        }
      }

      server.disconnect?.();
      setBtStatus(`Etiqueta enviada com sucesso para ${device.name || 'Impressora'}!`);
    } catch {
      setBtStatus('Pareamento cancelado ou falha ao enviar para a impressora Bluetooth.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{t('thermalTitle')}</h3>
            <p className="text-xs text-slate-500">{t('thermalDesc')}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable thermal label area */}
        <div
          id="thermal-label-print-area"
          className="mx-auto mb-5 w-full max-w-[340px] rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-slate-900"
        >
          <div className="mb-2 flex items-center justify-between border-b border-slate-900 pb-1 text-[10px] font-bold uppercase tracking-wider">
            <span>{churchName}</span>
            <span>LION KIDS</span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg font-black leading-tight">{child.nome}</p>
              <p className="mt-0.5 text-xs font-semibold text-slate-700">Sala: {room.nome}</p>

              {child.alergias.trim() ? (
                <div className="mt-2 flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-[11px] font-bold text-white">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">ALERGIA: {child.alergias}</span>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-slate-500">{t('noAllergies')}</p>
              )}

              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-[10px] font-bold uppercase text-slate-500">
                  {t('codeShort')}
                </span>
                <span className="font-mono text-2xl font-black tracking-widest">
                  {checkin.codigo_seguranca}
                </span>
              </div>
            </div>

            <div className="shrink-0 rounded border border-slate-200 p-1">
              <QRCodeSVG value={`LIONKIDS:${checkin.codigo_seguranca}:${checkin.id}`} size={76} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            onClick={() => window.print()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2.5 text-xs font-bold text-white hover:bg-amber-600"
          >
            <Printer className="h-4 w-4" />
            {t('printBtn')}
          </button>
          <button
            onClick={handleBluetoothPrint}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-blue-700"
          >
            <Bluetooth className="h-4 w-4" />
            {t('bluetoothBtn')}
          </button>
          <button
            onClick={handleCopyZPL}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? t('copied') : t('copyZpl')}
          </button>
          <button
            onClick={handleDownloadZPL}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
            {t('downloadZpl')}
          </button>
        </div>

        {btStatus && (
          <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-800">{btStatus}</p>
        )}
      </div>
    </div>
  );
}
