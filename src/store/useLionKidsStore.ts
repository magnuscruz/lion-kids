import { useEffect, useState, useCallback } from 'react';
import {
  AlertType,
  Checkin,
  Child,
  Church,
  Family,
  Guardian,
  LionKidsState,
  Room,
  RoomAlert,
  Volunteer,
} from '../types';
import { calculateAgeInMonths, generateSecurityCode } from '../utils/thermalPrint';

const STORAGE_KEY = 'lion_kids_state_v4';

async function syncApi(url: string, method: string, body?: unknown) {
  try {
    await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Offline or local dev without Pages Functions
  }
}

export const SEED_STATE: LionKidsState = {
  church: {
    id: 'ch-1',
    nome: 'Casa do Leão Coimbra',
    admin_email: 'magnuscruz@gmail.com',
    plano: 'pro',
    culto_atual: 'Culto de Domingo — 10h30',
  },
  families: [
    { id: 'fam-1', church_id: 'ch-1', sobrenome: 'Família Silva', is_visitante: false },
    { id: 'fam-2', church_id: 'ch-1', sobrenome: 'Família Oliveira', is_visitante: false },
    { id: 'fam-3', church_id: 'ch-1', sobrenome: 'Família Costa (Visitante)', is_visitante: true },
  ],
  guardians: [
    {
      id: 'usr-1',
      church_id: 'ch-1',
      family_id: 'fam-1',
      nome: 'Lucas Silva',
      telefone: '5511998765432',
      documento: 'RG 45.123.456-7',
      papel: 'pai',
    },
    {
      id: 'usr-2',
      church_id: 'ch-1',
      family_id: 'fam-1',
      nome: 'Mariana Silva',
      telefone: '5511998765433',
      documento: 'RG 44.987.654-3',
      papel: 'mae',
    },
    {
      id: 'usr-3',
      church_id: 'ch-1',
      family_id: 'fam-1',
      nome: 'Dona Helena Silva',
      telefone: '5511991112222',
      documento: 'RG 18.222.333-1',
      papel: 'avo',
    },
    {
      id: 'usr-4',
      church_id: 'ch-1',
      family_id: 'fam-2',
      nome: 'Rafael Oliveira',
      telefone: '5511988887777',
      documento: 'CPF 321.654.987-00',
      papel: 'pai',
    },
    {
      id: 'usr-5',
      church_id: 'ch-1',
      family_id: 'fam-3',
      nome: 'Camila Costa',
      telefone: '5511977776666',
      documento: 'RG 50.111.222-9',
      papel: 'mae',
    },
  ],
  volunteers: [
    {
      id: 'vol-1',
      church_id: 'ch-1',
      nome: 'Magnus Cruz',
      telefone: '351910000001',
      documento: 'Admin',
      papel: 'admin',
    },
    {
      id: 'vol-2',
      church_id: 'ch-1',
      nome: 'Tia Carol (Berçário)',
      telefone: '351910000002',
      documento: 'CC 12345678',
      papel: 'voluntario',
    },
  ],
  children: [
    {
      id: 'kid-1',
      family_id: 'fam-1',
      nome: 'Davi Silva',
      data_nascimento: '2024-06-15',
      alergias: 'Proteína do leite (APLV)',
      observacoes_medicas: 'Usa chupeta na hora do sono.',
    },
    {
      id: 'kid-2',
      family_id: 'fam-1',
      nome: 'Sofia Silva',
      data_nascimento: '2021-03-10',
      alergias: '',
      observacoes_medicas: '',
    },
    {
      id: 'kid-3',
      family_id: 'fam-2',
      nome: 'Gabriel Oliveira',
      data_nascimento: '2018-09-22',
      alergias: 'Amendoim e corante vermelho',
      observacoes_medicas: 'Asma leve — bombinha na mochila.',
    },
    {
      id: 'kid-4',
      family_id: 'fam-3',
      nome: 'Laura Costa',
      data_nascimento: '2022-11-05',
      alergias: '',
      observacoes_medicas: 'Primeira visita, um pouco tímida.',
    },
  ],
  rooms: [
    {
      id: 'room-1',
      church_id: 'ch-1',
      nome: 'Berçário (Leõezinhos)',
      idade_min_meses: 0,
      idade_max_meses: 23,
      capacidade: 12,
      cor: '#f59e0b',
    },
    {
      id: 'room-2',
      church_id: 'ch-1',
      nome: 'Maternal (Sementinhas)',
      idade_min_meses: 24,
      idade_max_meses: 59,
      capacidade: 20,
      cor: '#10b981',
    },
    {
      id: 'room-3',
      church_id: 'ch-1',
      nome: 'Primários (Heróis da Fé)',
      idade_min_meses: 60,
      idade_max_meses: 107,
      capacidade: 25,
      cor: '#3b82f6',
    },
    {
      id: 'room-4',
      church_id: 'ch-1',
      nome: 'Juniores (Tribo de Judá)',
      idade_min_meses: 108,
      idade_max_meses: 143,
      capacidade: 30,
      cor: '#8b5cf6',
    },
  ],
  checkins: [
    {
      id: 'chk-1',
      church_id: 'ch-1',
      child_id: 'kid-1',
      room_id: 'room-1',
      codigo_seguranca: 'A49',
      status: 'em_sala',
      checkin_por: 'Lucas Silva (Pré-check-in)',
      data_hora_entrada: new Date(Date.now() - 25 * 60000).toISOString(),
    },
    {
      id: 'chk-2',
      church_id: 'ch-1',
      child_id: 'kid-2',
      room_id: 'room-2',
      codigo_seguranca: 'B17',
      status: 'aguardando',
      checkin_por: 'Lucas Silva (Pré-check-in)',
      data_hora_entrada: new Date(Date.now() - 5 * 60000).toISOString(),
    },
    {
      id: 'chk-3',
      church_id: 'ch-1',
      child_id: 'kid-3',
      room_id: 'room-3',
      codigo_seguranca: 'C82',
      status: 'em_sala',
      checkin_por: 'Voluntária Ana (Portaria)',
      data_hora_entrada: new Date(Date.now() - 40 * 60000).toISOString(),
    },
  ],
  alerts: [
    {
      id: 'al-1',
      checkin_id: 'chk-1',
      child_id: 'kid-1',
      room_id: 'room-1',
      tipo: 'fralda',
      mensagem: 'Troca de fralda necessária no Berçário.',
      enviado_por: 'Tia Carol (Berçário)',
      lido: false,
      created_at: new Date(Date.now() - 4 * 60000).toISOString(),
    },
  ],
};

function loadState(): LionKidsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_STATE;
    return JSON.parse(raw) as LionKidsState;
  } catch {
    return SEED_STATE;
  }
}

export function useLionKidsStore(churchId: string | null) {
  const [state, setState] = useState<LionKidsState>(loadState);

  const persist = useCallback((updater: (prev: LionKidsState) => LionKidsState) => {
    setState((prev) => {
      const next = updater(prev);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  useEffect(() => {
    if (!churchId) return;
    // Sync from Cloudflare D1 only after login for the selected church
    const fetchCloudState = async () => {
      try {
        const res = await fetch(`/api/state?church_id=${encodeURIComponent(churchId)}`);
        if (!res.ok) return;
        const cloud = (await res.json()) as LionKidsState;
        if (cloud && cloud.church && cloud.rooms && cloud.rooms.length > 0) {
          setState(cloud);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cloud));
        }
      } catch {
        // Running locally without D1
      }
    };
    fetchCloudState();
    const interval = setInterval(fetchCloudState, 15000);
    return () => clearInterval(interval);
  }, [churchId]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as LionKidsState);
        } catch {
          // ignore malformed storage
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const suggestRoomForChild = useCallback(
    (birthDateStr: string): Room | undefined => {
      const months = calculateAgeInMonths(birthDateStr);
      return (
        state.rooms.find((r) => months >= r.idade_min_meses && months <= r.idade_max_meses) ||
        state.rooms[0]
      );
    },
    [state.rooms]
  );

  const addChild = useCallback(
    (child: Omit<Child, 'id'>) => {
      const newChild: Child = { ...child, id: `kid-${Date.now()}` };
      persist((prev) => ({ ...prev, children: [...prev.children, newChild] }));
      syncApi('/api/children', 'POST', newChild);
      return newChild;
    },
    [persist]
  );

  const addGuardian = useCallback(
    (guardian: Omit<Guardian, 'id' | 'church_id'>) => {
      const newGuardian: Guardian = {
        ...guardian,
        id: `usr-${Date.now()}`,
        church_id: state.church.id,
      };
      persist((prev) => ({ ...prev, guardians: [...prev.guardians, newGuardian] }));
      syncApi('/api/users', 'POST', newGuardian);
      return newGuardian;
    },
    [persist, state.church.id]
  );

  const removeGuardian = useCallback(
    (guardianId: string) => {
      persist((prev) => ({
        ...prev,
        guardians: prev.guardians.filter((g) => g.id !== guardianId),
      }));
      syncApi(`/api/users?id=${encodeURIComponent(guardianId)}`, 'DELETE');
    },
    [persist]
  );

  const addVolunteer = useCallback(
    (volunteer: Omit<Volunteer, 'id' | 'church_id'>) => {
      const newVol: Volunteer = {
        ...volunteer,
        id: `vol-${Date.now()}`,
        church_id: state.church.id,
      };
      persist((prev) => ({ ...prev, volunteers: [newVol, ...(prev.volunteers || [])] }));
      syncApi('/api/users', 'POST', newVol);
      return newVol;
    },
    [persist, state.church.id]
  );

  const removeVolunteer = useCallback(
    (volunteerId: string) => {
      persist((prev) => ({
        ...prev,
        volunteers: (prev.volunteers || []).filter((v) => v.id !== volunteerId),
      }));
      syncApi(`/api/users?id=${encodeURIComponent(volunteerId)}`, 'DELETE');
    },
    [persist]
  );

  const createCheckin = useCallback(
    (
      childId: string,
      roomId: string,
      checkinPor: string,
      initialStatus: 'aguardando' | 'em_sala' = 'aguardando'
    ) => {
      const activeCodes = state.checkins
        .filter((c) => c.status !== 'finalizado')
        .map((c) => c.codigo_seguranca);
      const codigo = generateSecurityCode(activeCodes);
      const newCheckin: Checkin = {
        id: `chk-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        church_id: state.church.id,
        child_id: childId,
        room_id: roomId,
        codigo_seguranca: codigo,
        status: initialStatus,
        checkin_por: checkinPor,
        data_hora_entrada: new Date().toISOString(),
      };
      persist((prev) => ({ ...prev, checkins: [newCheckin, ...prev.checkins] }));
      syncApi('/api/checkins', 'POST', { checkin: newCheckin });
      return newCheckin;
    },
    [persist, state.checkins, state.church.id]
  );

  const confirmEntry = useCallback(
    (checkinId: string, volunteerName: string) => {
      let updatedBy = volunteerName;
      persist((prev) => ({
        ...prev,
        checkins: prev.checkins.map((c) => {
          if (c.id !== checkinId) return c;
          updatedBy = `${c.checkin_por} → Confirmado por ${volunteerName}`;
          return { ...c, status: 'em_sala', checkin_por: updatedBy };
        }),
      }));
      syncApi('/api/checkins', 'PATCH', {
        id: checkinId,
        status: 'em_sala',
        checkin_por: updatedBy,
      });
    },
    [persist]
  );

  const completeCheckout = useCallback(
    (checkinId: string, checkoutPor: string) => {
      const now = new Date().toISOString();
      persist((prev) => ({
        ...prev,
        checkins: prev.checkins.map((c) =>
          c.id === checkinId
            ? {
                ...c,
                status: 'finalizado',
                checkout_por: checkoutPor,
                data_hora_saida: now,
              }
            : c
        ),
      }));
      syncApi('/api/checkins', 'PATCH', {
        id: checkinId,
        status: 'finalizado',
        checkout_por: checkoutPor,
        data_hora_saida: now,
      });
    },
    [persist]
  );

  const quickVisitorCheckin = useCallback(
    (payload: {
      guardianName: string;
      phone: string;
      document: string;
      childName: string;
      birthDate: string;
      allergies: string;
      foto_url?: string;
      roomId: string;
      volunteerName: string;
    }) => {
      const ts = Date.now();
      const familyId = `fam-${ts}`;
      const childId = `kid-${ts}`;
      const guardianId = `usr-${ts}`;

      const newFamily: Family = {
        id: familyId,
        church_id: state.church.id,
        sobrenome: `Visitante — ${payload.guardianName.split(' ')[0]}`,
        is_visitante: true,
      };
      const newGuardian: Guardian = {
        id: guardianId,
        church_id: state.church.id,
        family_id: familyId,
        nome: payload.guardianName,
        telefone: payload.phone,
        documento: payload.document || 'Visitante',
        papel: 'pai',
      };
      const newChild: Child = {
        id: childId,
        family_id: familyId,
        nome: payload.childName,
        data_nascimento: payload.birthDate,
        alergias: payload.allergies,
        observacoes_medicas: 'Cadastro rápido de visitante na portaria.',
        foto_url: payload.foto_url,
      };

      const activeCodes = state.checkins
        .filter((c) => c.status !== 'finalizado')
        .map((c) => c.codigo_seguranca);
      const newCheckin: Checkin = {
        id: `chk-${ts}`,
        church_id: state.church.id,
        child_id: childId,
        room_id: payload.roomId,
        codigo_seguranca: generateSecurityCode(activeCodes),
        status: 'em_sala',
        checkin_por: `${payload.volunteerName} (Visitante Rápido)`,
        data_hora_entrada: new Date().toISOString(),
      };

      persist((prev) => ({
        ...prev,
        families: [newFamily, ...prev.families],
        guardians: [newGuardian, ...prev.guardians],
        children: [newChild, ...prev.children],
        checkins: [newCheckin, ...prev.checkins],
      }));

      syncApi('/api/checkins', 'POST', {
        family: newFamily,
        guardian: newGuardian,
        child: newChild,
        checkin: newCheckin,
      });

      return { child: newChild, checkin: newCheckin };
    },
    [persist, state.checkins, state.church.id]
  );

  const sendAlert = useCallback(
    (checkin: Checkin, tipo: AlertType, mensagem: string, enviadoPor: string) => {
      const newAlert: RoomAlert = {
        id: `al-${Date.now()}`,
        checkin_id: checkin.id,
        child_id: checkin.child_id,
        room_id: checkin.room_id,
        tipo,
        mensagem,
        enviado_por: enviadoPor,
        lido: false,
        created_at: new Date().toISOString(),
      };
      persist((prev) => ({ ...prev, alerts: [newAlert, ...prev.alerts] }));
      syncApi('/api/alerts', 'POST', newAlert);
      return newAlert;
    },
    [persist]
  );

  const markAlertRead = useCallback(
    (alertId: string) => {
      persist((prev) => ({
        ...prev,
        alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, lido: true } : a)),
      }));
      syncApi('/api/alerts', 'PATCH', { id: alertId, lido: true });
    },
    [persist]
  );

  const addRoom = useCallback(
    (room: Omit<Room, 'id' | 'church_id'>) => {
      const newRoom: Room = { ...room, id: `room-${Date.now()}`, church_id: state.church.id };
      persist((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
      syncApi('/api/rooms', 'POST', newRoom);
    },
    [persist, state.church.id]
  );

  const deleteRoom = useCallback(
    (roomId: string) => {
      persist((prev) => ({ ...prev, rooms: prev.rooms.filter((r) => r.id !== roomId) }));
      syncApi(`/api/rooms?id=${encodeURIComponent(roomId)}`, 'DELETE');
    },
    [persist]
  );

  const updateChurch = useCallback(
    (patch: Partial<Church>) => {
      persist((prev) => ({ ...prev, church: { ...prev.church, ...patch } }));
      syncApi('/api/church', 'PATCH', { id: state.church.id, ...patch });
    },
    [persist, state.church.id]
  );

  const resetDemoData = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_STATE));
    setState(SEED_STATE);
  }, []);

  return {
    state,
    suggestRoomForChild,
    addChild,
    addGuardian,
    removeGuardian,
    addVolunteer,
    removeVolunteer,
    createCheckin,
    confirmEntry,
    completeCheckout,
    quickVisitorCheckin,
    sendAlert,
    markAlertRead,
    addRoom,
    deleteRoom,
    updateChurch,
    resetDemoData,
  };
}

export type LionKidsStore = ReturnType<typeof useLionKidsStore>;
