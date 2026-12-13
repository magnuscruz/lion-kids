import { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Download, IdCard, Plus, RotateCcw, Settings, ShieldCheck, Trash2, UserCheck, Users, XCircle } from 'lucide-react';
import { LionKidsStore } from '../store/useLionKidsStore';
import { useI18n } from '../i18n/I18nContext';
import { PhotoPicker } from './PhotoPicker';
import { BadgeData, BadgeModal } from './BadgeModal';

export function AdminView({ store }: { store: LionKidsStore }) {
  const { t } = useI18n();
  const { state, addRoom, deleteRoom, addVolunteer, removeVolunteer, updateChurch, refresh } =
    store;

  const [accessRequests, setAccessRequests] = useState<
    Array<{
      id: string;
      nome: string;
      email: string;
      telefone: string;
      role: string;
      status: string;
    }>
  >([]);
  const [roleDraft, setRoleDraft] = useState<Record<string, 'pais' | 'voluntario' | 'admin'>>({});

  const loadAccessRequests = async () => {
    if (!state.church.id) return;
    try {
      const res = await fetch(`/api/access?church_id=${encodeURIComponent(state.church.id)}`);
      if (res.ok) {
        const data = (await res.json()) as { requests: typeof accessRequests };
        setAccessRequests(data.requests || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAccessRequests();
  }, [state.church.id]);

  const handleReviewAccess = async (id: string, status: 'aprovado' | 'recusado') => {
    const role = roleDraft[id] || 'pais';
    await fetch('/api/access', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status, role: status === 'aprovado' ? role : undefined }),
    });
    loadAccessRequests();
  };

  const [activeBadge, setActiveBadge] = useState<BadgeData | null>(null);
  const [volForm, setVolForm] = useState<{
    nome: string;
    telefone: string;
    documento: string;
    foto_url: string;
    papel: 'voluntario' | 'admin';
  }>({
    nome: '',
    telefone: '',
    documento: '',
    foto_url: '',
    papel: 'voluntario',
  });

  const handleAddVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volForm.nome.trim()) return;
    addVolunteer({
      nome: volForm.nome.trim(),
      telefone: volForm.telefone.trim(),
      documento: volForm.documento.trim(),
      foto_url: volForm.foto_url || undefined,
      papel: volForm.papel,
    });
    setVolForm({ nome: '', telefone: '', documento: '', foto_url: '', papel: 'voluntario' });
  };

  const [roomForm, setRoomForm] = useState({
    nome: '',
    idade_min_meses: 0,
    idade_max_meses: 24,
    capacidade: 20,
    cor: '#f59e0b',
  });

  const emSala = state.checkins.filter((c) => c.status === 'em_sala').length;
  const aguardando = state.checkins.filter((c) => c.status === 'aguardando').length;
  const finalizados = state.checkins.filter((c) => c.status === 'finalizado').length;

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.nome.trim()) return;
    addRoom({
      ...roomForm,
      nome: roomForm.nome.trim(),
    });
    setRoomForm({ nome: '', idade_min_meses: 0, idade_max_meses: 24, capacidade: 20, cor: '#f59e0b' });
  };

  const handleExportCSV = () => {
    const header = 'Codigo,Crianca,Sala,Status,Entrada,Saida,CheckinPor,CheckoutPor\n';
    const rows = state.checkins
      .map((chk) => {
        const child = state.children.find((c) => c.id === chk.child_id)?.nome || '';
        const room = state.rooms.find((r) => r.id === chk.room_id)?.nome || '';
        return [
          chk.codigo_seguranca,
          `"${child}"`,
          `"${room}"`,
          chk.status,
          chk.data_hora_entrada,
          chk.data_hora_saida || '',
          `"${chk.checkin_por}"`,
          `"${chk.checkout_por || ''}"`,
        ].join(',');
      })
      .join('\n');

    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-frequencia-lion-kids.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">{t('metricInRoom')}</p>
          <p className="mt-1 text-3xl font-black text-emerald-600">{emSala}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">{t('metricPreCheckin')}</p>
          <p className="mt-1 text-3xl font-black text-amber-500">{aguardando}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">{t('metricFinished')}</p>
          <p className="mt-1 text-3xl font-black text-slate-700">{finalizados}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">{t('metricFamilies')}</p>
          <p className="mt-1 text-3xl font-black text-blue-600">{state.families.length}</p>
        </div>
      </div>

      {/* Rooms configuration */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <Users className="h-5 w-5 text-amber-500" />
          {t('roomsAndAges')}
        </h2>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {state.rooms.map((room) => {
            const count = state.checkins.filter(
              (c) => c.room_id === room.id && c.status === 'em_sala'
            ).length;
            const pct = Math.min(100, Math.round((count / room.capacidade) * 100));
            return (
              <div
                key={room.id}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900">{room.nome}</h3>
                    <p className="text-xs text-slate-500">
                      {room.idade_min_meses} a {room.idade_max_meses} meses • Capacidade:{' '}
                      {room.capacidade}
                    </p>
                  </div>
                  {state.rooms.length > 1 && (
                    <button
                      onClick={() => deleteRoom(room.id)}
                      className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs font-semibold">
                    <span>Ocupação</span>
                    <span>
                      {count} / {room.capacidade} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: room.cor }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleAddRoom} className="grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-5">
          <input
            required
            placeholder="Nome da nova sala"
            value={roomForm.nome}
            onChange={(e) => setRoomForm({ ...roomForm, nome: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs sm:col-span-2"
          />
          <input
            type="number"
            min={0}
            placeholder="Mín (meses)"
            value={roomForm.idade_min_meses}
            onChange={(e) =>
              setRoomForm({ ...roomForm, idade_min_meses: Number(e.target.value) })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={1}
            placeholder="Máx (meses)"
            value={roomForm.idade_max_meses}
            onChange={(e) =>
              setRoomForm({ ...roomForm, idade_max_meses: Number(e.target.value) })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-white hover:bg-amber-600"
          >
            <Plus className="h-4 w-4" />
            Criar Sala
          </button>
        </form>
      </section>

      {/* Access Approvals */}
      <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <UserCheck className="h-5 w-5 text-amber-500" />
            Solicitações de Acesso ({accessRequests.filter((r) => r.status === 'pendente').length}{' '}
            pendentes)
          </h2>
          <button
            onClick={loadAccessRequests}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Atualizar
          </button>
        </div>

        {accessRequests.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma solicitação de acesso ainda. Novos utilizadores podem solicitar acesso na tela
            de login.
          </p>
        ) : (
          <div className="space-y-2">
            {accessRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {req.nome}{' '}
                    <span
                      className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        req.status === 'aprovado'
                          ? 'bg-emerald-100 text-emerald-800'
                          : req.status === 'recusado'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {req.status} {req.role !== 'pendente' ? `• ${req.role}` : ''}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {req.email} {req.telefone ? `• ${req.telefone}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={roleDraft[req.id] || (req.role !== 'pendente' ? req.role : 'pais')}
                    onChange={(e) =>
                      setRoleDraft({
                        ...roleDraft,
                        [req.id]: e.target.value as 'pais' | 'voluntario' | 'admin',
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-semibold"
                  >
                    <option value="pais">Pais</option>
                    <option value="voluntario">Voluntário / Equipe</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button
                    onClick={() => handleReviewAccess(req.id, 'aprovado')}
                    className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Aprovar
                  </button>
                  <button
                    onClick={() => handleReviewAccess(req.id, 'recusado')}
                    className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Recusar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Volunteers Management */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          Voluntários & Equipe ({(state.volunteers || []).length})
        </h2>

        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          {(state.volunteers || []).map((vol) => (
            <div
              key={vol.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
            >
              <div className="flex items-center gap-3">
                {vol.foto_url ? (
                  <img
                    src={vol.foto_url}
                    alt={vol.nome}
                    className="h-10 w-10 rounded-full border border-slate-200 object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-500">
                    {vol.nome.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {vol.nome}{' '}
                    <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      {vol.papel}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {vol.telefone} {vol.documento ? `• ${vol.documento}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setActiveBadge({
                      id: vol.id,
                      name: vol.nome,
                      role: 'volunteer',
                      roleLabel: vol.papel === 'admin' ? 'Administrador' : 'Voluntário',
                      subtitle: vol.documento || vol.telefone,
                      qrValue: `LIONKIDS:BADGE:VOLUNTEER:${vol.id}:${state.church.id}`,
                    })
                  }
                  className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  <IdCard className="h-3.5 w-3.5" />
                  Crachá
                </button>
                {vol.papel !== 'admin' && (
                  <button
                    onClick={() => removeVolunteer(vol.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddVolunteer} className="grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <input
            required
            placeholder="Nome do voluntário"
            value={volForm.nome}
            onChange={(e) => setVolForm({ ...volForm, nome: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            required
            placeholder="WhatsApp (ex: 351912345678)"
            value={volForm.telefone}
            onChange={(e) => setVolForm({ ...volForm, telefone: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            placeholder="Documento / CC (opcional)"
            value={volForm.documento}
            onChange={(e) => setVolForm({ ...volForm, documento: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
            <PhotoPicker
              value={volForm.foto_url}
              onChange={(url) => setVolForm({ ...volForm, foto_url: url })}
              churchId={state.church.id}
              label="Foto do voluntário"
            />
            <button
              type="submit"
              className="flex items-center gap-1 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Cadastrar Voluntário
            </button>
          </div>
        </form>
      </section>

      {/* Attendance Report */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <BarChart3 className="h-5 w-5 text-blue-600" />
            {t('attendanceReport')}
          </h2>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />
            {t('exportCsv')}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3">Código</th>
                <th className="py-2 pr-3">Criança</th>
                <th className="py-2 pr-3">Sala</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Entrada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.checkins.map((chk) => {
                const child = state.children.find((c) => c.id === chk.child_id);
                const room = state.rooms.find((r) => r.id === chk.room_id);
                return (
                  <tr key={chk.id}>
                    <td className="py-2.5 pr-3 font-mono font-bold">{chk.codigo_seguranca}</td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">{child?.nome}</td>
                    <td className="py-2.5 pr-3 text-slate-600">{room?.nome}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          chk.status === 'em_sala'
                            ? 'bg-emerald-100 text-emerald-800'
                            : chk.status === 'aguardando'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {chk.status}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-500">
                      {new Date(chk.data_hora_entrada).toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Church Settings */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Settings className="h-5 w-5 text-slate-600" />
            {t('churchSettings')}
          </h2>
          <button
            onClick={() => refresh()}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sincronizar D1
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              {t('churchNameLabel')}
            </label>
            <input
              value={state.church.nome}
              onChange={(e) => updateChurch({ nome: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              {t('adminEmailLabel')}
            </label>
            <input
              type="email"
              value={state.church.admin_email}
              onChange={(e) => updateChurch({ admin_email: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              {t('currentServiceLabel')}
            </label>
            <input
              value={state.church.culto_atual}
              onChange={(e) => updateChurch({ culto_atual: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* Customizable Badge Colors per Role */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-bold text-slate-600">
            Cores dos Crachás (Impressão & Digital)
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              <span>Crianças</span>
              <input
                type="color"
                value={state.church.badge_color_child || '#f59e0b'}
                onChange={(e) => updateChurch({ badge_color_child: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              <span>Pais / Responsáveis</span>
              <input
                type="color"
                value={state.church.badge_color_parent || '#2563eb'}
                onChange={(e) => updateChurch({ badge_color_parent: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              <span>Voluntários</span>
              <input
                type="color"
                value={state.church.badge_color_volunteer || '#059669'}
                onChange={(e) => updateChurch({ badge_color_volunteer: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border-0 bg-transparent"
              />
            </label>
          </div>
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
