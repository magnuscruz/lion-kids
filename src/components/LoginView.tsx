import { useEffect, useState } from 'react';
import { Globe, Lock, LogIn, KeyRound, UserPlus } from 'lucide-react';
import { AuthSession } from '../types';
import { useI18n } from '../i18n/I18nContext';
import { LOCALE_LABELS, Locale } from '../i18n/translations';

const AVAILABLE_CHURCHES = [{ id: 'ch-1', nome: 'Casa do Leão Coimbra' }];

interface LoginViewProps {
  onLogin: (session: AuthSession) => void;
}

export function LoginView({ onLogin }: LoginViewProps) {
  const { locale, setLocale, t } = useI18n();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [churches, setChurches] = useState(AVAILABLE_CHURCHES);
  const [churchId, setChurchId] = useState(AVAILABLE_CHURCHES[0].id);

  // Login fields
  const [identifier, setIdentifier] = useState('');
  const [pin, setPin] = useState('');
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
          setChurches(data.churches);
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
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          church_id: churchId,
          identifier: identifier.trim(),
          pin: pin.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        session?: AuthSession;
        requires2FA?: boolean;
        delivery?: string;
        previewCode?: string;
        error?: string;
      };

      if (res.ok && data.requires2FA) {
        setOtpStep(true);
        setOtpInfo(
          data.delivery === 'email'
            ? `Senha validada! Digite o código de 6 dígitos enviado para ${identifier.trim()}.`
            : `Senha validada! Modo preview (configure RESEND_API_KEY para envio real). Código: ${data.previewCode}`
        );
        return;
      }

      if (res.ok && data.session) {
        onLogin(data.session);
        return;
      }

      setError(data.error || 'Credenciais inválidas.');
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
              <p className="text-xs text-slate-500">{t('loginSubtitle')}</p>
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
              {t('loginTabSignIn')}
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
              {t('loginTabRequest')}
            </button>
          </div>
        )}

        {mode === 'register' ? (
          <form onSubmit={handleRequestAccess} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t('loginChurchLabel')}
              </label>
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
              placeholder={t('fullNamePlaceholder')}
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              type="email"
              placeholder="child@lionkids.com"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              placeholder={t('whatsappPlaceholder')}
              value={regPhone}
              onChange={(e) => setRegPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            />
            <input
              required
              type="password"
              minLength={4}
              placeholder={t('loginCreatePasswordPlaceholder')}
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
              {loading ? t('loginSending') : t('loginRequestBtn')}
            </button>
          </form>
        ) : otpStep ? (
          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <p className="font-bold">{t('login2FATitle')}</p>
              <p className="mt-1">{otpInfo}</p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t('login2FACodeLabel')}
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
              {loading ? t('loginVerifying') : t('login2FAVerifyBtn')}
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
              {t('loginBack')}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t('loginChurchLabel')}
              </label>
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
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t('loginEmailLabel')}
              </label>
              <input
                required
                type="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="child@lionkids.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                {t('loginPasswordLabel')}
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="password"
                  minLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm"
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-bold text-white shadow-xs hover:bg-amber-600 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? t('loginValidating') : `${t('loginEnterChurch')} ${selectedChurch.nome}`}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-[11px] text-slate-400">{t('loginFooterHint')}</p>
      </div>
    </div>
  );
}
