import { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  IdCard,
  LogOut,
  MessageCircle,
  Printer,
  QrCode,
  Search,
  UserPlus,
} from 'lucide-react';
import { LionKidsStore } from '../store/useLionKidsStore';
import { AlertType, Checkin, Child, Room } from '../types';
import { formatAge } from '../utils/thermalPrint';
import { parseLionKidsQR } from '../utils/qrParser';
import { ThermalLabelModal } from './ThermalLabelModal';
import { useI18n } from '../i18n/I18nContext';
import { PhotoPicker } from './PhotoPicker';
import { BadgeData, BadgeModal } from './BadgeModal';
import { QrScannerModal } from './QrScannerModal';

export function StaffView({ store }: { store: LionKidsStore }) {
  const { t } = useI18n();
  const {
    state,
    confirmEntry,
    completeCheckout,
    quickVisitorCheckin,
    sendAlert,
    suggestRoomForChild,
  } = store;

  const [tab, setTab] = useState<'portaria' | 'salas' | 'visitante'>('portaria');
  const [search, setSearch] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('all');
  const [checkoutModal, setCheckoutModal] = useState<Checkin | null>(null);
  const [checkoutCodeInput, setCheckoutCodeInput] = useState('');
  const [checkoutGuardian, setCheckoutGuardian] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [activeBadge, setActiveBadge] = useState<BadgeData | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [printTarget, setPrintTarget] = useState<{
    child: Child;
    room: Room;
    checkin: Checkin;
  } | null>(null);

  const [visitorForm, setVisitorForm] = useState({
    guardianName: '',
    phone: '',
    document: '',
    childName: '',
    birthDate: '2021-05-10',
    allergies: '',
    foto_url: '',
    roomId: state.rooms[1]?.id || state.rooms[0]?.id || '',
  });

  const activeCheckins = state.checkins.filter((c) => c.status !== 'finalizado');

  const filteredCheckins = activeCheckins.filter((chk) => {
    const child = state.children.find((c) => c.id === chk.child_id);
    if (!child) return false;
    if (selectedRoomId !== 'all' && chk.room_id !== selectedRoomId) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      child.nome.toLowerCase().includes(q) || chk.codigo_seguranca.toLowerCase().includes(q)
    );
  });

  const handleQuickAlert = (chk: Checkin, tipo: AlertType, label: string) => {
    sendAlert(chk, tipo, label, 'Equipe de Sala');
    if ('Notification' in window && Notification.permission === 'granted') {
      const child = state.children.find((c) => c.id === chk.child_id);
      new Notification(`Lion Kids — ${child?.nome}`, { body: label });
    }
  };

  const openWhatsApp = (child: Child, message: string) => {
    const guardian = state.guardians.find((g) => g.family_id === child.family_id);
    const phone = guardian?.telefone.replace(/\D/g, '') || '';
    const text = encodeURIComponent(
      `Olá ${guardian?.nome || ''}! Aqui é a equipe do Lion Kids (${state.church.nome}). Sobre ${child.nome}: ${message}`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const handleVisitorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visitorForm.guardianName.trim() || !visitorForm.childName.trim()) return;
    const room =
      state.rooms.find((r) => r.id === visitorForm.roomId) ||
      suggestRoomForChild(visitorForm.birthDate);
    if (!room) return;

    const { child, checkin } = await quickVisitorCheckin({
      ...visitorForm,
      roomId: room.id,
      volunteerName: 'Portaria',
    });

    setVisitorForm({
      guardianName: '',
      phone: '',
      document: '',
      childName: '',
      birthDate: '2021-05-10',
      allergies: '',
      foto_url: '',
      roomId: state.rooms[1]?.id || state.rooms[0]?.id || '',
    });
    setPrintTarget({ child, room, checkin });
    setTab('portaria');
  };

  const handleQrScan = (raw: string) => {
    setScannerOpen(false);
    const parsed = parseLionKidsQR(raw);
    if (!parsed) {
      setScanFeedback({ type: 'err', text: `QR não reconhecido: "${raw.slice(0, 40)}"` });
      return;
    }

    if (parsed.type === 'checkin' || parsed.type === 'code') {
      const match = activeCheckins.find(
        (c) =>
          (parsed.type === 'checkin' && c.id === parsed.checkinId) ||
          c.codigo_seguranca.toUpperCase() === parsed.code.toUpperCase()
      );
      if (!match) {
        setScanFeedback({ type: 'err', text: `Nenhum check-in ativo encontrado para o código ${parsed.code}.` });
        return;
      }
      const child = state.children.find((c) => c.id === match.child_id);
      setTab('portaria');
      setSearch(match.codigo_seguranca);
      if (match.status === 'em_sala') {
        setCheckoutModal(match);
        setCheckoutCodeInput(match.codigo_seguranca);
        setCheckoutError('');
        setScanFeedback({ type: 'ok', text: `Etiqueta lida: ${child?.nome || match.codigo_seguranca} — pronto para checkout.` });
      } else {
        setScanFeedback({ type: 'ok', text: `Pré-check-in localizado: ${child?.nome || match.codigo_seguranca} (${match.codigo_seguranca}).` });
      }
      return;
    }

    if (parsed.type === 'badge') {
      if (parsed.role === 'CHILD') {
        const child = state.children.find((c) => c.id === parsed.entityId);
        if (!child) {
          setScanFeedback({ type: 'err', text: 'Crachá de criança não encontrado nesta igreja.' });
          return;
        }
        const active = activeCheckins.find((c) => c.child_id === child.id);
        setTab('portaria');
        setSearch(child.nome);
        setScanFeedback({
          type: 'ok',
          text: active
            ? `Crachá lido: ${child.nome} (Código ativo: ${active.codigo_seguranca})`
            : `Crachá lido: ${child.nome} (sem check-in ativo no momento).`,
        });
        return;
      }

      if (parsed.role === 'PARENT') {
        const guardian = state.guardians.find((g) => g.id === parsed.entityId);
        if (!guardian) {
          setScanFeedback({ type: 'err', text: 'Crachá de responsável não encontrado nesta igreja.' });
          return;
        }
        const familyChildren = state.children.filter((c) => c.family_id === guardian.family_id);
        const active = activeCheckins.find((chk) => familyChildren.some((c) => c.id === chk.child_id));
        setTab('portaria');
        if (active) {
          const child = familyChildren.find((c) => c.id === active.child_id);
          setSearch(active.codigo_seguranca);
          setCheckoutGuardian(guardian.nome);
          if (active.status === 'em_sala') {
            setCheckoutModal(active);
            setCheckoutCodeInput(active.codigo_seguranca);
            setCheckoutError('');
          }
          setScanFeedback({
            type: 'ok',
            text: `Responsável verificado: ${guardian.nome} • Criança: ${child?.nome || ''} (${active.codigo_seguranca})`,
          });
        } else {
          setScanFeedback({ type: 'ok', text: `Responsável verificado: ${guardian.nome} (sem crianças em sala).` });
        }
        return;
      }

      if (parsed.role === 'VOLUNTEER') {
        const vol = state.volunteers.find((v) => v.id === parsed.entityId);
        setScanFeedback(
          vol
            ? { type: 'ok', text: `Crachá de voluntário validado: ${vol.nome} (${vol.papel}).` }
            : { type: 'err', text: 'Crachá de voluntário não encontrado nesta igreja.' }
        );
      }
    }
  };

  const handleConfirmCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutModal) return;
    const parsed = parseLionKidsQR(checkoutCodeInput);
    const normalizedCode =
      parsed && (parsed.type === 'checkin' || parsed.type === 'code')
        ? parsed.code
        : checkoutCodeInput.trim().toUpperCase();
    if (normalizedCode !== checkoutModal.codigo_seguranca.toUpperCase()) {
      setCheckoutError('Código de segurança inválido! Confira o comprovante dos pais.');
      return;
    }
    completeCheckout(checkoutModal.id, checkoutGuardian || 'Responsável autorizado');
    setCheckoutModal(null);
    setCheckoutCodeInput('');
    setCheckoutGuardian('');
    setCheckoutError('');
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            {t('staffBannerTitle')}
          </p>
          <p className="text-sm text-slate-700">{t('staffBannerDesc')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
          >
            <QrCode className="h-4 w-4" />
            Ler QR
          </button>
          <div className="flex gap-1.5 rounded-xl bg-white p-1 shadow-xs">
          {(
            [
              ['portaria', t('subtabGate')],
              ['salas', t('subtabRooms')],
              ['visitante', t('subtabVisitor')],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      </div>

      {scanFeedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            scanFeedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{scanFeedback.text}</span>
          <button
            type="button"
            onClick={() => setScanFeedback(null)}
            className="ml-3 text-[11px] font-bold underline"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Quick Visitor Mode */}
      {tab === 'visitante' && (
        <form
          onSubmit={handleVisitorSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="mb-4 flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-blue-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">{t('quickVisitorTitle')}</h2>
              <p className="text-xs text-slate-500">{t('quickVisitorDesc')}</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Nome do responsável"
              value={visitorForm.guardianName}
              onChange={(e) => setVisitorForm({ ...visitorForm, guardianName: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              placeholder="WhatsApp (ex: 5511999998888)"
              value={visitorForm.phone}
              onChange={(e) => setVisitorForm({ ...visitorForm, phone: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              placeholder="Documento (RG/CPF — opcional)"
              value={visitorForm.document}
              onChange={(e) => setVisitorForm({ ...visitorForm, document: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Nome da criança"
              value={visitorForm.childName}
              onChange={(e) => setVisitorForm({ ...visitorForm, childName: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              type="date"
              value={visitorForm.birthDate}
              onChange={(e) => setVisitorForm({ ...visitorForm, birthDate: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <select
              value={visitorForm.roomId}
              onChange={(e) => setVisitorForm({ ...visitorForm, roomId: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            >
              {state.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>
            <input
              placeholder="Alergias ou restrições médicas (se houver)"
              value={visitorForm.allergies}
              onChange={(e) => setVisitorForm({ ...visitorForm, allergies: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm sm:col-span-2"
            />
            <div className="sm:col-span-2">
              <PhotoPicker
                value={visitorForm.foto_url}
                onChange={(url) => setVisitorForm({ ...visitorForm, foto_url: url })}
                churchId={state.church.id}
                label="Foto da criança"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            {t('finishVisitorBtn')}
          </button>
        </form>
      )}

      {/* Portaria or Salas list */}
      {tab !== 'visitante' && (
        <>
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700"
            >
              <option value="all">
                {t('allRooms')} ({activeCheckins.length})
              </option>
              {state.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nome}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3">
            {filteredCheckins.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                Nenhuma criança encontrada com esse filtro.
              </div>
            )}

            {filteredCheckins.map((chk) => {
              const child = state.children.find((c) => c.id === chk.child_id);
              const room = state.rooms.find((r) => r.id === chk.room_id);
              if (!child || !room) return null;

              return (
                <div
                  key={chk.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {child.foto_url && (
                          <img
                            src={child.foto_url}
                            alt={child.nome}
                            className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover"
                          />
                        )}
                        <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-mono text-sm font-black text-amber-400">
                          {chk.codigo_seguranca}
                        </span>
                        <h3 className="text-base font-bold text-slate-900">{child.nome}</h3>
                        <span className="text-xs text-slate-500">
                          ({formatAge(child.data_nascimento)})
                        </span>
                      </div>
                      <p className="text-xs font-medium text-slate-600">
                        Sala: <span className="font-bold">{room.nome}</span> • Status:{' '}
                        <span
                          className={
                            chk.status === 'em_sala'
                              ? 'font-bold text-emerald-700'
                              : 'font-bold text-amber-600'
                          }
                        >
                          {chk.status === 'em_sala' ? 'Em Sala' : 'Aguardando na Portaria'}
                        </span>
                      </p>

                      {child.alergias && (
                        <p className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          ALERGIA: {child.alergias}
                        </p>
                      )}
                      {child.observacoes_medicas && (
                        <p className="text-xs text-slate-500">Obs: {child.observacoes_medicas}</p>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap gap-2">
                      {chk.status === 'aguardando' && (
                        <button
                          onClick={() => confirmEntry(chk.id, 'Portaria')}
                          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {t('confirmEntry')}
                        </button>
                      )}
                      <button
                        onClick={() =>
                          setActiveBadge({
                            id: child.id,
                            name: child.nome,
                            role: 'child',
                            roleLabel: 'Criança',
                            subtitle: `${room.nome} • Cód: ${chk.codigo_seguranca}`,
                            qrValue: `LIONKIDS:BADGE:CHILD:${child.id}:${state.church.id}`,
                          })
                        }
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <IdCard className="h-4 w-4" />
                        Crachá
                      </button>
                      <button
                        onClick={() => setPrintTarget({ child, room, checkin: chk })}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        <Printer className="h-4 w-4" />
                        {t('labelBtn')}
                      </button>
                      {chk.status === 'em_sala' && (
                        <button
                          onClick={() => {
                            setCheckoutModal(chk);
                            setCheckoutCodeInput('');
                            setCheckoutError('');
                          }}
                          className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          <LogOut className="h-4 w-4" />
                          {t('checkoutBtn')}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick Room Alerts */}
                  {tab === 'salas' && chk.status === 'em_sala' && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <span className="flex items-center gap-1 text-xs font-bold text-slate-500">
                        <BellRing className="h-3.5 w-3.5 text-rose-500" />
                        {t('notifyParents')}
                      </span>
                      {(
                        [
                          ['choro', t('alertCrying')],
                          ['fralda', t('alertDiaper')],
                          ['atencao', t('alertAttention')],
                        ] as const
                      ).map(([type, label]) => (
                        <button
                          key={type}
                          onClick={() => handleQuickAlert(chk, type, label)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                        >
                          {label}
                        </button>
                      ))}
                      <button
                        onClick={() =>
                          openWhatsApp(child, 'Precisamos da sua presença na sala, por favor.')
                        }
                        className="ml-auto flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Checkout Verification Modal */}
      {checkoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmCheckout}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Validação de Check-out Seguro</h3>
            <p className="mt-1 text-xs text-slate-500">
              Confira o código no celular dos pais e verifique se o adulto está na lista autorizada.
            </p>

            {(() => {
              const child = state.children.find((c) => c.id === checkoutModal.child_id);
              const authorized = state.guardians.filter((g) => g.family_id === child?.family_id);
              return (
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs font-bold uppercase text-slate-400">
                      Adultos Autorizados para {child?.nome}
                    </p>
                    <div className="mt-2 space-y-1.5">
                      {authorized.map((g) => (
                        <label
                          key={g.id}
                          className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white p-2 text-xs"
                        >
                          <input
                            type="radio"
                            name="guardian"
                            required
                            value={`${g.nome} (${g.documento})`}
                            onChange={(e) => setCheckoutGuardian(e.target.value)}
                          />
                          <span className="font-bold text-slate-800">{g.nome}</span>
                          <span className="text-slate-500">• {g.documento}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">
                      Digite o Código Único de Segurança (ex: {checkoutModal.codigo_seguranca})
                    </label>
                    <input
                      required
                      value={checkoutCodeInput}
                      onChange={(e) => {
                        setCheckoutCodeInput(e.target.value);
                        setCheckoutError('');
                      }}
                      placeholder="Ex: A49"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-lg font-black uppercase tracking-widest"
                    />
                    {checkoutError && (
                      <p className="mt-1 text-xs font-bold text-rose-600">{checkoutError}</p>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCheckoutModal(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                Liberar Criança
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Thermal Label Modal */}
      {printTarget && (
        <ThermalLabelModal
          child={printTarget.child}
          room={printTarget.room}
          checkin={printTarget.checkin}
          churchName={state.church.nome}
          onClose={() => setPrintTarget(null)}
        />
      )}
      {activeBadge && (
        <BadgeModal
          badge={activeBadge}
          church={state.church}
          onClose={() => setActiveBadge(null)}
        />
      )}
      {scannerOpen && (
        <QrScannerModal
          onScan={handleQrScan}
          onClose={() => setScannerOpen(false)}
        />
      )}
    </div>
  );
}
