import { useEffect, useState } from 'react';
import { KeyRound, Mail, ShieldCheck, X } from 'lucide-react';
import { AuthSession } from '../types';

interface ProfileModalProps {
  session: AuthSession;
  onClose: () => void;
}

export function ProfileModal({ session, onClose }: ProfileModalProps) {
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving2FA, setSaving2FA] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch(`/api/profile?email=${encodeURIComponent(session.emailOrPhone)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { two_factor_enabled?: boolean } | null) => {
        if (data) setTwoFactorEnabled(Boolean(data.two_factor_enabled));
      })
      .finally(() => setLoadingProfile(false));
  }, [session.emailOrPhone]);

  const handleToggle2FA = async () => {
    setSaving2FA(true);
    setStatusMsg('');
    setErrorMsg('');
    const next = !twoFactorEnabled;
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: session.emailOrPhone, two_factor_enabled: next }),
      });
      if (res.ok) {
        setTwoFactorEnabled(next);
        setStatusMsg(
          next
            ? 'Duplo fator (2FA) por e-mail ativado para seus próximos logins.'
            : 'Duplo fator (2FA) desativado.'
        );
      } else {
        setErrorMsg('Erro ao atualizar preferência de 2FA.');
      }
    } finally {
      setSaving2FA(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: session.emailOrPhone,
        current_password: currentPassword,
        new_password: newPassword,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (res.ok) {
      setStatusMsg('Senha atualizada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
    } else {
      setErrorMsg(data.error || 'Erro ao alterar senha.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Perfil do Utilizador</h3>
            <p className="text-xs text-slate-500">
              {session.emailOrPhone} • <span className="uppercase">{session.role}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 2FA Toggle */}
        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-bold text-slate-900">Duplo Fator (2FA) por E-mail</p>
                <p className="text-xs text-slate-500">
                  Quando ativo, após validar sua senha, enviaremos um código de 6 dígitos para o seu
                  e-mail.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={loadingProfile || saving2FA}
              onClick={handleToggle2FA}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                twoFactorEnabled
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
              }`}
            >
              {twoFactorEnabled ? 'Ativo' : 'Desativado'}
            </button>
          </div>
        </div>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="space-y-3 border-t border-slate-100 pt-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <KeyRound className="h-4 w-4 text-slate-400" />
            Alterar Senha
          </p>
          <input
            required
            type="password"
            placeholder="Senha atual"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            type="password"
            minLength={4}
            placeholder="Nova senha (mín. 4 caracteres)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            <ShieldCheck className="h-4 w-4" />
            Salvar Nova Senha
          </button>
        </form>

        {statusMsg && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            {statusMsg}
          </p>
        )}
        {errorMsg && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}
