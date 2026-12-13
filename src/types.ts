export type ChurchPlan = 'starter' | 'pro' | 'enterprise';

export interface Church {
  id: string;
  nome: string;
  admin_email: string;
  logo_url?: string;
  plano: ChurchPlan;
  culto_atual: string;
  badge_color_child?: string;
  badge_color_parent?: string;
  badge_color_volunteer?: string;
}

export interface Family {
  id: string;
  church_id: string;
  sobrenome: string;
  is_visitante: boolean;
}

export type UserRole = 'pai' | 'mae' | 'avo' | 'autorizado' | 'voluntario' | 'admin';

export interface Guardian {
  id: string;
  church_id: string;
  family_id: string;
  nome: string;
  telefone: string;
  documento: string;
  foto_url?: string;
  papel: Exclude<UserRole, 'voluntario' | 'admin'>;
}

export interface Volunteer {
  id: string;
  church_id: string;
  nome: string;
  telefone: string;
  documento: string;
  foto_url?: string;
  papel: 'voluntario' | 'admin';
}

export interface Child {
  id: string;
  family_id: string;
  nome: string;
  data_nascimento: string; // YYYY-MM-DD
  alergias: string;
  observacoes_medicas: string;
  foto_url?: string;
}

export interface Room {
  id: string;
  church_id: string;
  nome: string;
  idade_min_meses: number;
  idade_max_meses: number;
  capacidade: number;
  cor: string;
}

export type CheckinStatus = 'aguardando' | 'em_sala' | 'finalizado';

export interface Checkin {
  id: string;
  church_id: string;
  child_id: string;
  room_id: string;
  codigo_seguranca: string;
  status: CheckinStatus;
  checkin_por: string;
  checkout_por?: string;
  data_hora_entrada: string;
  data_hora_saida?: string;
}

export type AlertType = 'choro' | 'fralda' | 'atencao' | 'personalizado';

export interface RoomAlert {
  id: string;
  checkin_id: string;
  child_id: string;
  room_id: string;
  tipo: AlertType;
  mensagem: string;
  enviado_por: string;
  lido: boolean;
  created_at: string;
}

export interface AuthSession {
  churchId: string;
  churchName: string;
  emailOrPhone: string;
  name: string;
  role: 'admin' | 'voluntario' | 'pais';
  familyId?: string;
}

export interface LionKidsState {
  church: Church;
  families: Family[];
  guardians: Guardian[];
  volunteers: Volunteer[];
  children: Child[];
  rooms: Room[];
  checkins: Checkin[];
  alerts: RoomAlert[];
}
