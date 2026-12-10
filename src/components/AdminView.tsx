import { useState } from 'react';
import { BarChart3, Download, Plus, RotateCcw, Settings, Trash2, Users } from 'lucide-react';
import { LionKidsStore } from '../store/useLionKidsStore';
import { useI18n } from '../i18n/I18nContext';

export function AdminView({ store }: { store: LionKidsStore }) {
  const { t } = useI18n();
  const { state, addRoom, deleteRoom, updateChurch, resetDemoData } = store;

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
            onClick={resetDemoData}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('resetDemo')}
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
      </section>
    </div>
  );
}
