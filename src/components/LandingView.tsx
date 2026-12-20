import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  IdCard,
  Printer,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

interface LandingViewProps {
  onOpenLogin: () => void;
}

const FEATURES = [
  {
    icon: QrCode,
    title: 'Check-in & Check-out por QR Code',
    desc: 'Código de segurança único por culto e leitura instantânea pela câmara do telemóvel ou pistola leitora USB.',
  },
  {
    icon: Printer,
    title: 'Etiquetas Térmicas 60×40mm',
    desc: 'Imprima diretamente pelo navegador, exporte ZPL para impressoras Zebra/térmicas 203 DPI ou envie via Web Bluetooth.',
  },
  {
    icon: IdCard,
    title: 'Crachás Digitais e Imprimíveis',
    desc: 'Crachás oficiais sem foto (privacidade de menores) com cores configuráveis por papel: Criança, Pais e Voluntários.',
  },
  {
    icon: AlertTriangle,
    title: 'Alergias e Salas por Faixa Etária',
    desc: 'Destaque visual imediato de alergias na etiqueta e sugestão automática da sala ideal conforme a idade da criança.',
  },
  {
    icon: BellRing,
    title: 'Alertas em Tempo Real aos Pais',
    desc: 'Chame os responsáveis discretamente em caso de choro, troca de fralda ou necessidade médica com um toque.',
  },
  {
    icon: Building2,
    title: 'Multi-Igreja & PWA Instalável',
    desc: 'Funciona em iOS, Android, Windows e macOS sem loja de apps, com isolamento seguro por igreja e 2FA por e-mail.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Pré-check-in Rápido',
    desc: 'Pais fazem o pré-check-in pelo telemóvel antes do culto ou a portaria regista visitantes em segundos.',
  },
  {
    step: '02',
    title: 'Etiqueta Térmica + QR Code',
    desc: 'A criança entra na sala identificada com código único e alerta de alergias visível para os voluntários.',
  },
  {
    step: '03',
    title: 'Retirada 100% Verificada',
    desc: 'No final do culto, a equipa lê o QR do comprovante ou crachá do responsável para libertar a criança com segurança.',
  },
];

const FAQS = [
  {
    q: 'O que é o Lion Kids?',
    a: 'O Lion Kids é uma aplicação web instalável (PWA) criada para gerir a segurança e o check-in do ministério infantil em igrejas, com etiquetas térmicas, leitura de QR Code e alertas para pais.',
  },
  {
    q: 'Funciona com impressoras térmicas de etiquetas?',
    a: 'Sim. O Lion Kids suporta impressão direta pelo navegador (60×40mm), exportação em ZPL para impressoras Zebra/térmicas 203 DPI e envio direto via Web Bluetooth GATT.',
  },
  {
    q: 'Os dados das crianças ficam protegidos?',
    a: 'Sim. Todas as APIs exigem sessão autenticada com cookies HttpOnly assinados, isolamento estrito por igreja, senhas com PBKDF2 e opção de autenticação de dois fatores (2FA).',
  },
];

export function LandingView({ onOpenLogin }: LandingViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="Lion Kids" className="h-9 w-9 rounded-xl shadow-xs" />
            <div>
              <span className="text-base font-black tracking-tight text-slate-900">Lion Kids</span>
              <span className="ml-2 hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 sm:inline-block">
                lionkidsapp.eu
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="#funcionalidades"
              className="hidden text-xs font-semibold text-slate-600 hover:text-slate-900 sm:inline"
            >
              Funcionalidades
            </a>
            <a
              href="#como-funciona"
              className="hidden text-xs font-semibold text-slate-600 hover:text-slate-900 sm:inline"
            >
              Como funciona
            </a>
            <a
              href="#faq"
              className="hidden text-xs font-semibold text-slate-600 hover:text-slate-900 sm:inline"
            >
              FAQ
            </a>
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600"
            >
              Entrar na App
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
              <ShieldCheck className="h-4 w-4" />
              Segurança infantil para igrejas • PWA (PT / EN / ES)
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl sm:leading-tight">
              Sistema de Check-in e Segurança para Ministério Infantil de Igrejas
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              Organize a portaria, imprima etiquetas térmicas com QR Code e alertas de alergias,
              emita crachás digitais e notifique os pais em tempo real — tudo numa app leve e
              instalável em qualquer dispositivo.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenLogin}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-black text-slate-950 shadow-lg transition hover:bg-amber-400"
              >
                Aceder ao Lion Kids
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#funcionalidades"
                className="rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-slate-800"
              >
                Ver funcionalidades
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Sem instalação na App Store
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Impressoras térmicas ZPL & Bluetooth
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Leitura QR por câmara ou USB
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="funcionalidades" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Tudo o que o seu ministério infantil precisa no domingo
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Desenhado para equipas de voluntários, pais e administradores de igreja com foco em
            agilidade na portaria e proteção das crianças.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <article
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-amber-300"
              >
                <div className="mb-4 inline-flex rounded-xl bg-amber-50 p-2.5 text-amber-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="como-funciona" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            Como funciona em 3 passos
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.step} className="rounded-2xl bg-slate-50 p-6">
                <span className="font-mono text-2xl font-black text-amber-500">{s.step}</span>
                <h3 className="mt-3 text-base font-bold text-slate-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
          Perguntas Frequentes
        </h2>
        <div className="mt-8 space-y-4">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <h3 className="text-sm font-bold text-slate-900 sm:text-base">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()} <strong>Lion Kids</strong> (lionkidsapp.eu) — Gestão e
            Segurança para Ministério Infantil.
          </p>
          <button
            type="button"
            onClick={onOpenLogin}
            className="font-bold text-amber-600 hover:text-amber-700"
          >
            Entrar / Solicitar Acesso →
          </button>
        </div>
      </footer>
    </div>
  );
}
