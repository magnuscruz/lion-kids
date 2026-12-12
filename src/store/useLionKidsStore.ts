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

const EMPTY_STATE: LionKidsState = {
  church: {
    id: '',
    nome: '',
    admin_email: '',
    plano: 'pro',
    culto_atual: '',
  },
  families: [],
  guardians: [],
  volunteers: [],
  children: [],
  rooms: [],
  checkins: [],
  alerts: [],
};

async function apiRequest(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || `API error ${res.status}`);
  }
  return res.json().catch(() => ({}));
}

export function useLionKidsStore(churchId: string | null) {
  const [state, setState] = useState<LionKidsState>(EMPTY_STATE);
  const [loading, setLoading] = useState<boolean>(Boolean(churchId));
  const [dbError, setDbError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!churchId) return;
    try {
      const res = await fetch(`/api/state?church_id=${encodeURIComponent(churchId)}`);
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Erro ao carregar lion-kids-db (${res.status})`);
      }
      const cloud = (await res.json()) as LionKidsState;
      setState(cloud);
      setDbError(null);
    } catch (e) {
      setDbError(e instanceof Error ? e.message : 'Erro ao conectar ao lion-kids-db (D1).');
    } finally {
      setLoading(false);
    }
  }, [churchId]);

  useEffect(() => {
    if (!churchId) {
      setState(EMPTY_STATE);
      setLoading(false);
      setDbError(null);
      return;
    }
    setLoading(true);
    refresh();
    const interval = setInterval(refresh, 15000);
    return () => clearInterval(interval);
  }, [churchId, refresh]);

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

  const ensureFamily = useCallback(
    async (familyId: string | undefined, fallbackName = 'Nova Família'): Promise<string> => {
      if (familyId && state.families.some((f) => f.id === familyId)) {
        return familyId;
      }
      const newFamily: Family = {
        id: `fam-${Date.now()}`,
        church_id: state.church.id,
        sobrenome: fallbackName,
        is_visitante: false,
      };
      setState((prev) => ({ ...prev, families: [newFamily, ...prev.families] }));
      await apiRequest('/api/families', 'POST', newFamily);
      return newFamily.id;
    },
    [state.church.id, state.families]
  );

  const addChild = useCallback(
    async (child: Omit<Child, 'id'>) => {
      const resolvedFamilyId = await ensureFamily(child.family_id, `Família ${child.nome.split(' ').slice(-1)[0]}`);
      const newChild: Child = { ...child, family_id: resolvedFamilyId, id: `kid-${Date.now()}` };
      setState((prev) => ({ ...prev, children: [newChild, ...prev.children] }));
      await apiRequest('/api/children', 'POST', { ...newChild, church_id: state.church.id });
      return newChild;
    },
    [ensureFamily, state.church.id]
  );

  const searchExternalChildren = useCallback(
    async (query: string) => {
      if (!query.trim() || !state.church.id) return [];
      const res = await fetch(
        `/api/child-churches?q=${encodeURIComponent(query.trim())}&church_id=${encodeURIComponent(state.church.id)}`
      );
      if (!res.ok) return [];
      const data = (await res.json()) as {
        children: Array<Child & { home_church_name: string }>;
      };
      return data.children || [];
    },
    [state.church.id]
  );

  const linkChildToChurch = useCallback(
    async (childId: string) => {
      if (!state.church.id) return;
      await apiRequest('/api/child-churches', 'POST', {
        child_id: childId,
        church_id: state.church.id,
      });
      await refresh();
    },
    [refresh, state.church.id]
  );

  const addGuardian = useCallback(
    async (guardian: Omit<Guardian, 'id' | 'church_id'>) => {
      const resolvedFamilyId = await ensureFamily(guardian.family_id, `Família ${guardian.nome.split(' ')[0]}`);
      const newGuardian: Guardian = {
        ...guardian,
        family_id: resolvedFamilyId,
        id: `usr-${Date.now()}`,
        church_id: state.church.id,
      };
      setState((prev) => ({ ...prev, guardians: [newGuardian, ...prev.guardians] }));
      await apiRequest('/api/users', 'POST', newGuardian);
      return newGuardian;
    },
    [ensureFamily, state.church.id]
  );

  const removeGuardian = useCallback(async (guardianId: string) => {
    setState((prev) => ({
      ...prev,
      guardians: prev.guardians.filter((g) => g.id !== guardianId),
    }));
    await apiRequest(`/api/users?id=${encodeURIComponent(guardianId)}`, 'DELETE');
  }, []);

  const addVolunteer = useCallback(
    async (volunteer: Omit<Volunteer, 'id' | 'church_id'>) => {
      const newVol: Volunteer = {
        ...volunteer,
        id: `vol-${Date.now()}`,
        church_id: state.church.id,
      };
      setState((prev) => ({ ...prev, volunteers: [newVol, ...prev.volunteers] }));
      await apiRequest('/api/users', 'POST', newVol);
      return newVol;
    },
    [state.church.id]
  );

  const removeVolunteer = useCallback(async (volunteerId: string) => {
    setState((prev) => ({
      ...prev,
      volunteers: prev.volunteers.filter((v) => v.id !== volunteerId),
    }));
    await apiRequest(`/api/users?id=${encodeURIComponent(volunteerId)}`, 'DELETE');
  }, []);

  const createCheckin = useCallback(
    async (
      childId: string,
      roomId: string,
      checkinPor: string,
      initialStatus: 'aguardando' | 'em_sala' = 'aguardando'
    ) => {
      const activeCodes = state.checkins
        .filter((c) => c.status !== 'finalizado')
        .map((c) => c.codigo_seguranca);
      const newCheckin: Checkin = {
        id: `chk-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        church_id: state.church.id,
        child_id: childId,
        room_id: roomId,
        codigo_seguranca: generateSecurityCode(activeCodes),
        status: initialStatus,
        checkin_por: checkinPor,
        data_hora_entrada: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, checkins: [newCheckin, ...prev.checkins] }));
      await apiRequest('/api/checkins', 'POST', { checkin: newCheckin });
      return newCheckin;
    },
    [state.checkins, state.church.id]
  );

  const confirmEntry = useCallback(async (checkinId: string, volunteerName: string) => {
    let updatedBy = volunteerName;
    setState((prev) => ({
      ...prev,
      checkins: prev.checkins.map((c) => {
        if (c.id !== checkinId) return c;
        updatedBy = `${c.checkin_por} → Confirmado por ${volunteerName}`;
        return { ...c, status: 'em_sala', checkin_por: updatedBy };
      }),
    }));
    await apiRequest('/api/checkins', 'PATCH', {
      id: checkinId,
      status: 'em_sala',
      checkin_por: updatedBy,
    });
  }, []);

  const completeCheckout = useCallback(async (checkinId: string, checkoutPor: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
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
    await apiRequest('/api/checkins', 'PATCH', {
      id: checkinId,
      status: 'finalizado',
      checkout_por: checkoutPor,
      data_hora_saida: now,
    });
  }, []);

  const quickVisitorCheckin = useCallback(
    async (payload: {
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

      setState((prev) => ({
        ...prev,
        families: [newFamily, ...prev.families],
        guardians: [newGuardian, ...prev.guardians],
        children: [newChild, ...prev.children],
        checkins: [newCheckin, ...prev.checkins],
      }));

      await apiRequest('/api/checkins', 'POST', {
        family: newFamily,
        guardian: newGuardian,
        child: newChild,
        checkin: newCheckin,
      });

      return { child: newChild, checkin: newCheckin };
    },
    [state.checkins, state.church.id]
  );

  const sendAlert = useCallback(
    async (checkin: Checkin, tipo: AlertType, mensagem: string, enviadoPor: string) => {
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
      setState((prev) => ({ ...prev, alerts: [newAlert, ...prev.alerts] }));
      await apiRequest('/api/alerts', 'POST', newAlert);
      return newAlert;
    },
    []
  );

  const markAlertRead = useCallback(async (alertId: string) => {
    setState((prev) => ({
      ...prev,
      alerts: prev.alerts.map((a) => (a.id === alertId ? { ...a, lido: true } : a)),
    }));
    await apiRequest('/api/alerts', 'PATCH', { id: alertId, lido: true });
  }, []);

  const addRoom = useCallback(
    async (room: Omit<Room, 'id' | 'church_id'>) => {
      const newRoom: Room = { ...room, id: `room-${Date.now()}`, church_id: state.church.id };
      setState((prev) => ({ ...prev, rooms: [...prev.rooms, newRoom] }));
      await apiRequest('/api/rooms', 'POST', newRoom);
    },
    [state.church.id]
  );

  const deleteRoom = useCallback(async (roomId: string) => {
    setState((prev) => ({ ...prev, rooms: prev.rooms.filter((r) => r.id !== roomId) }));
    await apiRequest(`/api/rooms?id=${encodeURIComponent(roomId)}`, 'DELETE');
  }, []);

  const updateChurch = useCallback(
    async (patch: Partial<Church>) => {
      setState((prev) => ({ ...prev, church: { ...prev.church, ...patch } }));
      await apiRequest('/api/church', 'PATCH', { id: state.church.id, ...patch });
    },
    [state.church.id]
  );

  return {
    state,
    loading,
    dbError,
    refresh,
    suggestRoomForChild,
    addChild,
    searchExternalChildren,
    linkChildToChurch,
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
  };
}

export type LionKidsStore = ReturnType<typeof useLionKidsStore>;
