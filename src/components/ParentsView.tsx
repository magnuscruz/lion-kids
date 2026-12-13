import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Baby,
  Bell,
  CheckCircle2,
  IdCard,
  Link2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { LionKidsStore } from '../store/useLionKidsStore';
import { formatAge } from '../utils/thermalPrint';
import { Guardian } from '../types';
import { useI18n } from '../i18n/I18nContext';
import { PhotoPicker } from './PhotoPicker';
import { BadgeData, BadgeModal } from './BadgeModal';

export function ParentsView({ store }: { store: LionKidsStore }) {
  const { t } = useI18n();
  const {
    state,
    suggestRoomForChild,
    addChild,
    searchExternalChildren,
    linkChildToChurch,
    addGuardian,
    removeGuardian,
    createCheckin,
    markAlertRead,
  } = store;

  const [selectedFamilyId, setSelectedFamilyId] = useState(state.families[0]?.id || '');
  const [activeBadge, setActiveBadge] = useState<BadgeData | null>(null);
  const [showAddChild, setShowAddChild] = useState(false);
  const [showLinkChild, setShowLinkChild] = useState(false);
  const [extQuery, setExtQuery] = useState('');
  const [extResults, setExtResults] = useState<
    Array<{ id: string; nome: string; data_nascimento: string; home_church_name: string }>
  >([]);
  const [showAddGuardian, setShowAddGuardian] = useState(false);

  const handleSearchExternal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await searchExternalChildren(extQuery);
    setExtResults(res);
  };

  const handleLinkExternal = async (childId: string) => {
    await linkChildToChurch(childId);
    setExtResults((prev) => prev.filter((c) => c.id !== childId));
    setShowLinkChild(false);
  };

  const [childForm, setChildForm] = useState({
    nome: '',
    data_nascimento: '2022-01-15',
    alergias: '',
    observacoes_medicas: '',
    foto_url: '',
  });

  const [guardianForm, setGuardianForm] = useState<{
    nome: string;
    telefone: string;
    documento: string;
    foto_url: string;
    papel: Guardian['papel'];
  }>({
    nome: '',
    telefone: '',
    documento: '',
    foto_url: '',
    papel: 'autorizado',
  });

  const familyChildren = state.children.filter((c) => c.family_id === selectedFamilyId);
  const familyGuardians = state.guardians.filter((g) => g.family_id === selectedFamilyId);
  const childIds = new Set(familyChildren.map((c) => c.id));

  const activeCheckins = state.checkins.filter(
    (c) => childIds.has(c.child_id) && c.status !== 'finalizado'
  );
  const familyAlerts = state.alerts.filter((a) => childIds.has(a.child_id));
  const unreadAlerts = familyAlerts.filter((a) => !a.lido);

  const handleAddChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!childForm.nome.trim()) return;
    addChild({
      family_id: selectedFamilyId,
      nome: childForm.nome.trim(),
      data_nascimento: childForm.data_nascimento,
      alergias: childForm.alergias.trim(),
      observacoes_medicas: childForm.observacoes_medicas.trim(),
      foto_url: childForm.foto_url || undefined,
    });
    setChildForm({
      nome: '',
      data_nascimento: '2022-01-15',
      alergias: '',
      observacoes_medicas: '',
      foto_url: '',
    });
    setShowAddChild(false);
  };

  const handleAddGuardian = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardianForm.nome.trim()) return;
    addGuardian({
      family_id: selectedFamilyId,
      nome: guardianForm.nome.trim(),
      telefone: guardianForm.telefone.trim(),
      documento: guardianForm.documento.trim(),
      foto_url: guardianForm.foto_url || undefined,
      papel: guardianForm.papel,
    });
    setGuardianForm({ nome: '', telefone: '', documento: '', foto_url: '', papel: 'autorizado' });
    setShowAddGuardian(false);
  };

  const handlePreCheckin = (childId: string, birthDate: string) => {
    const room = suggestRoomForChild(birthDate);
    if (!room) return;
    const primaryGuardian = familyGuardians[0]?.nome || 'Responsável';
    createCheckin(childId, room.id, `${primaryGuardian} (Pré-check-in)`, 'aguardando');
  };

  return (
    <div className="space-y-6">
      {/* Family selector for demo */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            {t('parentsBannerTitle')}
          </p>
          <p className="text-sm text-slate-700">{t('parentsBannerDesc')}</p>
        </div>
        <select
          value={selectedFamilyId}
          onChange={(e) => setSelectedFamilyId(e.target.value)}
          className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800"
        >
          {state.families.map((f) => (
            <option key={f.id} value={f.id}>
              {f.sobrenome}
            </option>
          ))}
        </select>
      </div>

      {/* Real-time alerts */}
      {familyAlerts.length > 0 && (
        <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-rose-900">
              <Bell className="h-4 w-4 text-rose-600" />
              {t('roomNotifications')} ({unreadAlerts.length} {t('newCount')})
            </h2>
          </div>
          <div className="space-y-2">
            {familyAlerts.map((alert) => {
              const child = state.children.find((c) => c.id === alert.child_id);
              const room = state.rooms.find((r) => r.id === alert.room_id);
              return (
                <div
                  key={alert.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${
                    alert.lido
                      ? 'border-rose-100 bg-white/70 opacity-75'
                      : 'border-rose-300 bg-white shadow-xs'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {child?.nome} — <span className="text-rose-700">{alert.mensagem}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {room?.nome} • {alert.enviado_por} •{' '}
                      {new Date(alert.created_at).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  {!alert.lido && (
                    <button
                      onClick={() => markAlertRead(alert.id)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      {t('ackAlert')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Digital Passes (Security Code + QR Code) */}
      {activeCheckins.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-bold text-slate-900">
            {t('digitalPasses')} ({state.church.culto_atual})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {activeCheckins.map((chk) => {
              const child = state.children.find((c) => c.id === chk.child_id);
              const room = state.rooms.find((r) => r.id === chk.room_id);
              if (!child || !room) return null;
              return (
                <div
                  key={chk.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="space-y-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        chk.status === 'em_sala'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {chk.status === 'em_sala' ? t('statusInRoom') : t('statusWaiting')}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">{child.nome}</h3>
                    <p className="text-xs font-medium text-slate-600">{room.nome}</p>
                    <div className="pt-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {t('securityCode')}
                      </p>
                      <p className="font-mono text-3xl font-black tracking-widest text-amber-600">
                        {chk.codigo_seguranca}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 rounded-xl border border-slate-100 bg-slate-50 p-2">
                    <QRCodeSVG value={`LIONKIDS:${chk.codigo_seguranca}:${chk.id}`} size={96} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Children list + Pre-check-in */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Baby className="h-5 w-5 text-amber-500" />
            {t('myChildren')}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => {
                setShowLinkChild((v) => !v);
                setShowAddChild(false);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <Link2 className="h-4 w-4" />
              Vincular de Outra Igreja
            </button>
            <button
              onClick={() => {
                setShowAddChild((v) => !v);
                setShowLinkChild(false);
              }}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
            >
              <Plus className="h-4 w-4" />
              {t('addChild')}
            </button>
          </div>
        </div>

        {showLinkChild && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
            <p className="mb-2 text-xs font-bold text-slate-700">
              Busque uma criança já cadastrada em outra igreja Lion Kids para vincular a{' '}
              {state.church.nome} e liberar check-in:
            </p>
            <form onSubmit={handleSearchExternal} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={extQuery}
                  onChange={(e) => setExtQuery(e.target.value)}
                  placeholder="Digite o nome da criança..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Buscar
              </button>
            </form>
            {extResults.length > 0 && (
              <div className="mt-3 space-y-2">
                {extResults.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{c.nome}</p>
                      <p className="text-xs text-slate-500">
                        {formatAge(c.data_nascimento)} • Origem: {c.home_church_name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLinkExternal(c.id)}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      Vincular & Liberar Check-in
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {showAddChild && (
          <form
            onSubmit={handleAddChild}
            className="mb-4 grid gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4 sm:grid-cols-2"
          >
            <input
              required
              placeholder="Nome completo da criança"
              value={childForm.nome}
              onChange={(e) => setChildForm({ ...childForm, nome: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              type="date"
              value={childForm.data_nascimento}
              onChange={(e) => setChildForm({ ...childForm, data_nascimento: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              placeholder="Alergias (ex: Leite, Amendoim)"
              value={childForm.alergias}
              onChange={(e) => setChildForm({ ...childForm, alergias: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              placeholder="Observações médicas / necessidades especiais"
              value={childForm.observacoes_medicas}
              onChange={(e) =>
                setChildForm({ ...childForm, observacoes_medicas: e.target.value })
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
              <PhotoPicker
                value={childForm.foto_url}
                onChange={(url) => setChildForm({ ...childForm, foto_url: url })}
                churchId={state.church.id}
                label="Foto da criança"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddChild(false)}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                >
                  Salvar Criança
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {familyChildren.map((child) => {
            const active = activeCheckins.find((c) => c.child_id === child.id);
            const suggestedRoom = suggestRoomForChild(child.data_nascimento);
            return (
              <div
                key={child.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4"
              >
                <div>
                  <div className="flex items-center gap-3">
                    {child.foto_url && (
                      <img
                        src={child.foto_url}
                        alt={child.nome}
                        className="h-11 w-11 shrink-0 rounded-full border border-slate-200 object-cover"
                      />
                    )}
                    <div>
                      <h3 className="font-bold text-slate-900">{child.nome}</h3>
                      <p className="text-xs text-slate-500">
                        {formatAge(child.data_nascimento)} • Sala sugerida: {suggestedRoom?.nome}
                      </p>
                    </div>
                  </div>
                  {child.alergias && (
                    <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-1 text-xs font-bold text-rose-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Alergia: {child.alergias}
                    </p>
                  )}
                  {child.observacoes_medicas && (
                    <p className="mt-1.5 text-xs text-slate-600">{child.observacoes_medicas}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveBadge({
                        id: child.id,
                        name: child.nome,
                        role: 'child',
                        roleLabel: 'Criança',
                        subtitle: suggestedRoom?.nome,
                        qrValue: `LIONKIDS:BADGE:CHILD:${child.id}:${state.church.id}`,
                      })
                    }
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    <IdCard className="h-3.5 w-3.5" />
                    Crachá
                  </button>
                  {active ? (
                    <div className="flex-1 rounded-xl bg-slate-100 px-3 py-2 text-center text-xs font-bold text-slate-600">
                      {t('activeCheckinCode')} {active.codigo_seguranca}
                    </div>
                  ) : (
                    <button
                      onClick={() => handlePreCheckin(child.id, child.data_nascimento)}
                      className="flex-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      {t('doPreCheckin')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Authorized adults list */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            {t('authorizedAdults')}
          </h2>
          <button
            onClick={() => setShowAddGuardian((v) => !v)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <UserPlus className="h-4 w-4" />
            {t('addAuthorized')}
          </button>
        </div>

        {showAddGuardian && (
          <form
            onSubmit={handleAddGuardian}
            className="mb-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
          >
            <input
              required
              placeholder="Nome completo"
              value={guardianForm.nome}
              onChange={(e) => setGuardianForm({ ...guardianForm, nome: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="WhatsApp (ex: 5511999998888)"
              value={guardianForm.telefone}
              onChange={(e) => setGuardianForm({ ...guardianForm, telefone: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Documento (RG ou CPF)"
              value={guardianForm.documento}
              onChange={(e) => setGuardianForm({ ...guardianForm, documento: e.target.value })}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <select
              value={guardianForm.papel}
              onChange={(e) =>
                setGuardianForm({ ...guardianForm, papel: e.target.value as Guardian['papel'] })
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="pai">Pai</option>
              <option value="mae">Mãe</option>
              <option value="avo">Avô / Avó</option>
              <option value="autorizado">Outro Autorizado</option>
            </select>
            <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
              <PhotoPicker
                value={guardianForm.foto_url}
                onChange={(url) => setGuardianForm({ ...guardianForm, foto_url: url })}
                churchId={state.church.id}
                label="Foto"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddGuardian(false)}
                  className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Salvar Autorizado
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {familyGuardians.map((g) => (
            <div key={g.id} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {g.nome}{' '}
                  <span className="ml-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-600">
                    {g.papel}
                  </span>
                </p>
                <p className="text-xs text-slate-500">
                  {g.documento} • Tel: {g.telefone}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setActiveBadge({
                      id: g.id,
                      name: g.nome,
                      role: 'parent',
                      roleLabel: 'Pai / Responsável',
                      subtitle: g.documento || g.papel,
                      qrValue: `LIONKIDS:BADGE:PARENT:${g.id}:${state.church.id}`,
                    })
                  }
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <IdCard className="h-3.5 w-3.5" />
                  Crachá
                </button>
                {familyGuardians.length > 1 && (
                  <button
                    onClick={() => removeGuardian(g.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Remover autorizado"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
      {activeBadge && (
        <BadgeModal
          badge={activeBadge}
          church={state.church}
          onClose={() => setActiveBadge(null)}
        />
      )}
    </div>
  );
}
