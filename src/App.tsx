import { useEffect, useState } from 'react';
import { Bell, Download, Globe, LayoutDashboard, LogOut, Shield, UserCircle, Users } from 'lucide-react';
import { useLionKidsStore } from './store/useLionKidsStore';
import { ParentsView } from './components/ParentsView';
import { StaffView } from './components/StaffView';
import { AdminView } from './components/AdminView';
import { LoginView } from './components/LoginView';
import { LandingView } from './components/LandingView';
import { ProfileModal } from './components/ProfileModal';
import { useI18n } from './i18n/I18nContext';
import { LOCALE_LABELS, Locale } from './i18n/translations';
import { AuthSession } from './types';

type ModuleTab = 'pais' | 'equipe' | 'admin';

const SESSION_KEY = 'lion_kids_session_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function loadSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(loadSession);
  const store = useLionKidsStore(session?.churchId || null);
  const { locale, setLocale, t } = useI18n();

  const defaultTabForRole = (role: AuthSession['role']): ModuleTab => {
    if (role === 'admin') return 'admin';
    if (role === 'voluntario') return 'equipe';
    return 'pais';
  };

  const [activeTab, setActiveTab] = useState<ModuleTab>(
    session ? defaultTabForRole(session.role) : 'pais'
  );
  const [showLogin, setShowLogin] = useState<boolean>(
    () => window.location.hash === '#login' || new URLSearchParams(window.location.search).get('login') === '1'
  );
  const [showProfile, setShowProfile] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleLogin = (nextSession: AuthSession) => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setActiveTab(defaultTabForRole(nextSession.role));
  };

  const handleLogout = () => {
    fetch('/api/auth', { method: 'DELETE' }).catch(() => {});
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setShowLogin(true);
  };

  // Gate: show SEO landing page or login before any church data
  if (!session) {
    if (!showLogin) {
      return <LandingView onOpenLogin={() => setShowLogin(true)} />;
    }
    return (
      <div>
        <div className="bg-slate-900 px-4 py-2 text-center">
          <button
            type="button"
            onClick={() => setShowLogin(false)}
            className="text-xs font-semibold text-slate-300 hover:text-white"
          >
            ← Voltar à página inicial (lionkidsapp.eu)
          </button>
        </div>
        <LoginView onLogin={handleLogin} />
      </div>
    );
  }

  const unreadAlertsCount = store.state.alerts.filter((a) => !a.lido).length;
  const canSeeStaff = session.role === 'voluntario' || session.role === 'admin';
  const canSeeAdmin = session.role === 'admin';

  const handleInstallPWA = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    setInstallPrompt(null);
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="Lion Kids" className="h-9 w-9 rounded-xl shadow-xs" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black tracking-tight text-slate-900">Lion Kids</h1>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                  {session.role}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {store.state.church.nome} • {store.state.church.culto_atual}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <Globe className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
              {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  onClick={() => setLocale(loc)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                    locale === loc
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>

            {notifPermission === 'default' && (
              <button
                onClick={handleEnableNotifications}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Bell className="h-3.5 w-3.5 text-amber-500" />
                {t('enableAlerts')}
              </button>
            )}
            {installPrompt && (
              <button
                onClick={handleInstallPWA}
                className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
              >
                <Download className="h-3.5 w-3.5" />
                {t('installApp')}
              </button>
            )}
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <UserCircle className="h-3.5 w-3.5 text-amber-600" />
              Perfil
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              title={session.emailOrPhone}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        {/* Role-gated Module Switcher */}
        {(canSeeStaff || canSeeAdmin) && (
          <div className="mx-auto max-w-5xl px-4 pb-3">
            <nav
              className={`grid gap-2 rounded-2xl bg-slate-100 p-1 ${
                canSeeAdmin ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <button
                onClick={() => setActiveTab('pais')}
                className={`relative flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
                  activeTab === 'pais'
                    ? 'bg-white text-amber-600 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>{t('tabParents')}</span>
                {unreadAlertsCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-black text-white">
                    {unreadAlertsCount}
                  </span>
                )}
              </button>
              {canSeeStaff && (
                <button
                  onClick={() => setActiveTab('equipe')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
                    activeTab === 'equipe'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Shield className="h-4 w-4" />
                  <span>{t('tabStaff')}</span>
                </button>
              )}
              {canSeeAdmin && (
                <button
                  onClick={() => setActiveTab('admin')}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition sm:text-sm ${
                    activeTab === 'admin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>{t('tabAdmin')}</span>
                </button>
              )}
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 pt-6">
        {store.dbError && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
            Erro de conexão com o banco D1 (lion-kids-db): {store.dbError}
          </div>
        )}
        {store.loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm font-semibold text-slate-500">
            Carregando dados de {session.churchName} (lion-kids-db)...
          </div>
        ) : (
          <>
            {activeTab === 'pais' && <ParentsView store={store} />}
            {activeTab === 'equipe' && canSeeStaff && <StaffView store={store} />}
            {activeTab === 'admin' && canSeeAdmin && <AdminView store={store} />}
          </>
        )}
      </main>
      {showProfile && <ProfileModal session={session} onClose={() => setShowProfile(false)} />}
    </div>
  );
}

export default App;
