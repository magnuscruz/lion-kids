-- Schema Relacional Lion Kids (compatível com Cloudflare D1 / SQLite)

CREATE TABLE IF NOT EXISTS churches (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  admin_email TEXT NOT NULL,
  logo_url TEXT,
  plano TEXT NOT NULL DEFAULT 'starter' CHECK (plano IN ('starter', 'pro', 'enterprise')),
  culto_atual TEXT NOT NULL DEFAULT 'Culto de Domingo — 10h30',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS families (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  sobrenome TEXT NOT NULL,
  is_visitante INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  family_id TEXT REFERENCES families(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  documento TEXT,
  foto_url TEXT,
  papel TEXT NOT NULL CHECK (papel IN ('pai', 'mae', 'avo', 'autorizado', 'voluntario', 'admin')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS children (
  id TEXT PRIMARY KEY,
  family_id TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  data_nascimento TEXT NOT NULL,
  alergias TEXT DEFAULT '',
  observacoes_medicas TEXT DEFAULT '',
  foto_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  idade_min_meses INTEGER NOT NULL,
  idade_max_meses INTEGER NOT NULL,
  capacidade INTEGER NOT NULL DEFAULT 20,
  cor TEXT NOT NULL DEFAULT '#f59e0b'
);

CREATE TABLE IF NOT EXISTS checkins (
  id TEXT PRIMARY KEY,
  church_id TEXT NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  codigo_seguranca TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('aguardando', 'em_sala', 'finalizado')),
  checkin_por TEXT NOT NULL,
  checkout_por TEXT,
  data_hora_entrada TEXT NOT NULL,
  data_hora_saida TEXT
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  checkin_id TEXT NOT NULL REFERENCES checkins(id) ON DELETE CASCADE,
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('choro', 'fralda', 'atencao', 'personalizado')),
  mensagem TEXT NOT NULL,
  enviado_por TEXT NOT NULL,
  lido INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS auth_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  church_id TEXT NOT NULL,
  role TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS child_churches (
  child_id TEXT NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  church_id TEXT NOT NULL REFERENCES churches(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (child_id, church_id)
);
