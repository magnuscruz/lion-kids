import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Maximize2, Minimize2, Printer, X } from 'lucide-react';
import { Church } from '../types';

export type BadgeRole = 'child' | 'parent' | 'volunteer';

export interface BadgeData {
  id: string;
  name: string;
  role: BadgeRole;
  roleLabel: string;
  subtitle?: string;
  qrValue: string;
}

interface BadgeModalProps {
  badge: BadgeData;
  church: Church;
  onClose: () => void;
}

export function getBadgeColor(church: Church, role: BadgeRole): string {
  if (role === 'child') return church.badge_color_child || '#f59e0b';
  if (role === 'parent') return church.badge_color_parent || '#2563eb';
  return church.badge_color_volunteer || '#059669';
}

export function BadgeModal({ badge, church, onClose }: BadgeModalProps) {
  const [digitalFullscreen, setDigitalFullscreen] = useState(false);
  const color = getBadgeColor(church, badge.role);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        digitalFullscreen ? 'bg-slate-950' : 'bg-slate-900/60 backdrop-blur-xs'
      }`}
    >
      <div
        className={`w-full rounded-3xl bg-white shadow-2xl ${
          digitalFullscreen ? 'max-w-sm p-4' : 'max-w-md p-6'
        }`}
      >
        {!digitalFullscreen && (
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Crachá (Impressão & Digital)</h3>
              <p className="text-xs text-slate-500">
                Sem foto • QR Code + Função com cor configurada pela igreja
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* Printable & Digital Badge Card (NO PHOTO — QR Code + Role + Color) */}
        <div
          id="badge-print-area"
          className="mx-auto overflow-hidden rounded-2xl border-2 bg-white text-center shadow-sm"
          style={{ borderColor: color }}
        >
          {/* Colored header band */}
          <div className="px-4 py-4 text-white" style={{ backgroundColor: color }}>
            <p className="text-[11px] font-bold uppercase tracking-widest opacity-90">
              {church.nome || 'Lion Kids'}
            </p>
            <p className="mt-1 inline-block rounded-full bg-white/20 px-3 py-0.5 text-xs font-black uppercase tracking-wider">
              {badge.roleLabel}
            </p>
          </div>

          {/* Body: Name + QR Code (no photo) */}
          <div className="flex flex-col items-center px-5 py-6">
            <h4 className="text-xl font-black leading-tight text-slate-900">{badge.name}</h4>
            {badge.subtitle && (
              <p className="mt-1 text-xs font-semibold text-slate-500">{badge.subtitle}</p>
            )}

            <div
              className="mt-5 rounded-2xl border-2 p-3"
              style={{ borderColor: `${color}40` }}
            >
              <QRCodeSVG value={badge.qrValue} size={digitalFullscreen ? 180 : 156} />
            </div>

            <p className="mt-4 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              LION KIDS • CRACHÁ OFICIAL
            </p>
          </div>

          {/* Colored bottom bar */}
          <div className="h-2.5 w-full" style={{ backgroundColor: color }} />
        </div>

        {/* Action buttons */}
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
            style={{ backgroundColor: color }}
          >
            <Printer className="h-4 w-4" />
            Imprimir Crachá
          </button>
          <button
            type="button"
            onClick={() => setDigitalFullscreen((v) => !v)}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            {digitalFullscreen ? (
              <>
                <Minimize2 className="h-4 w-4" />
                Sair Tela Cheia
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" />
                Modo Digital
              </>
            )}
          </button>
          {digitalFullscreen && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600"
            >
              Fechar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
