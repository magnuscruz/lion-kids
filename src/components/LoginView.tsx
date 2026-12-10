import { useEffect, useState } from 'react';
import { Globe, Lock, LogIn, Mail, KeyRound, UserPlus } from 'lucide-react';
import { AuthSession } from '../types';
import { useI18n } from '../i18n/I18nContext';
import { LOCALE_LABELS, Locale } from '../i18n/translations';

const AVAILABLE_CHURCHES = [
  { id: 'ch-1', nome: 'Casa do Leão Coimbra', adminEmail: 'magnuscruz@gmail.com' },
];

interface LoginViewProps {
  onLogin: (session: AuthSession) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const { locale, setLocale } = useI18n();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [churches, setChurches] = useState(AVAILABLE_CHURCHES);
  const [churchId, setChurchId] = useState(AVAILABLE_CHURCHES[0].id);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
  const [use2FA, setUse2FA] = useState(true);
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpInfo, setOtpInfo] = useState('');

  // Register (Request Access) fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPin, setRegPin] = useState('');
  const [regSuccess, setRegSuccess] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/churches')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { churches?: Array<{ id: string; nome: string }> } | null) => {
        if (data?.churches && data.churches.length > 0) {
          setChurches(data.churches.map((c) => ({ ...c, adminEmail: 'magnuscruz@gmail.com' })));
          setChurchId(data.churches[0].id);
        }
      })
      .catch(() => {
        // fallback to default list
      });
  }, []);

  const selectedChurch = churches.find((c) => c.id === churchId) || churches[0];

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setRegSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          church_id: churchId,
          nome: regName.trim(),
          email: regEmail.trim(),
          telefone: regPhone.trim(),
          pin: regPin.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string };
      if (res.ok) {
        setRegSuccess(
          data.message ||
            'Solicitação enviada! Aguarde o administrador autorizar e atribuir seu perfil.'
        );
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegPin('');
        return;
      }
      setError(data.error || 'Erro ao solicitar acesso.');
    } catch {
      setError('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          church_id: churchId,
          email: identifier.trim(),
          code: otpCode.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        session?: AuthSession;
        error?: string;
      };
      if (res.ok && data.session) {
        onLogin(data.session);
        return;
      }
      setError(data.error || 'Código 2FA inválido.');
    } catch {
      setError('Erro ao verificar código 2FA.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (use2FA) {
        const res = await fetch('/api/auth-2fa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send',
            church_id: churchId,
            email: identifier.trim(),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          sent?: boolean;
          delivery?: string;
          previewCode?: string;
          error?: string;
        };
        if (res.ok && data.sent) {
          setOtpStep(true);
          setOtpInfo(
            data.delivery === 'email'
              ? `Código de 6 dígitos enviado para ${identifier.trim()}.`
              : `Modo preview (adicione RESEND_API_KEY no Cloudflare para envio real). Código: ${data.previewCode}`
          );
          return;
        }
        setError(data.error || 'Não foi possível enviar o código 2FA.');
        return;
      }

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          church_id: churchId,
          identifier: identifier.trim(),
          pin: pin.trim(),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { session: AuthSession };
        onLogin(data.session);
        return;
      }

      const errData = (await res.json().catch(() => ({}))) as { error?: string };
      setError(errData.error || 'Credenciais inválidas.');
    } catch {
      setError('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-lg">
        {/* Top bar: Brand + Language */}
        <div className="mb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="Lion Kids" className="h-10 w-10 rounded-xl shadow-xs" />
            <div>
              <h1 className="text-lg font-black tracking-tight text-slate-900">Lion Kids</h1>
              <p className="text-xs text-slate-500">Ministério Infantil • Acesso Seguro</p>
            </div>
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <Globe className="ml-1 h-3.5 w-3.5 text-slate-400" />
            {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  locale === loc ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                {LOCALE_LABELS[loc]}
              </button>
            ))}
          </div>
        </div>

        {/* Mode switcher: Entrar vs Solicitar Acesso */}
        {!otpStep && (
          <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setRegSuccess('');
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setRegSuccess('');
              }}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === 'register' ? 'bg-white text-amber-600 shadow-xs' : 'text-slate-600'
              }`}
            >
              Solicitar Acesso
            </button>
          </div>
        )}

        {mode === 'register' ? (
          <form onSubmit={handleRequestAccess} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Igreja</label>
              <select
                value={churchId}
                onChange={(e) => setChurchId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900"
              >
                {churches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
            <input
              required
              placeholder="Nome completo"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Seu e-mail"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              placeholder="WhatsApp (ex: 351912345678)"
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              type="password"
              minLength={4}
              placeholder="Crie um PIN / Senha (mín. 4 dígitos)"
              value={regPin}
              onChange={(e) => setRegPin(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </p>
            )}
            {regSuccess && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800">
                {regSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white hover:bg-amber-600 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Enviando...' : 'Solicitar Acesso ao Administrador'}
            </button>
          </form>
        ) : otpStep ? (
          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-bold">Verificação em Duas Etapas (2FA)</p>
              <p className="mt-1">{otpInfo}</p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Código de 6 dígitos
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="000000"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 font-mono text-lg font-black tracking-widest"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Verificando...' : 'Verificar Código e Entrar'}
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpStep(false);
                setOtpCode('');
                setError('');
              }}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800"
            >
              Voltar
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Igreja</label>
              <select
                value={churchId}
                onChange={(e) => setChurchId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900"
              >
                {churches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">E-mail</label>
              <input
                required
                type="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="magnuscruz@gmail.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            {!use2FA && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">
                  PIN / Senha de Acesso
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    type="password"
                    minLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="••••"
                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={use2FA}
                onChange={(e) => setUse2FA(e.target.checked)}
                className="h-4 w-4 rounded accent-amber-500"
              />
              <Mail className="h-4 w-4 text-amber-600" />
              <span>Usar duplo fator (2FA) por código enviado por e-mail</span>
            </label>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-xs hover:bg-amber-600 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading
                ? 'Processando...'
                : use2FA
                  ? 'Enviar Código 2FA por E-mail'
                  : `Entrar em ${selectedChurch.nome}`}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-[11px] text-slate-400">
          Novos utilizadores só entram após autorização e definição de perfil pelo administrador.
        </p>
      </div>
    </div>
  );
}
