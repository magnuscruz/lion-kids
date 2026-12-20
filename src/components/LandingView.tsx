import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Building2,
  CheckCircle2,
  Globe,
  IdCard,
  Printer,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { LOCALE_LABELS, Locale } from '../i18n/translations';

interface LandingViewProps {
  onOpenLogin: () => void;
}

const FEATURE_ICONS = [QrCode, Printer, IdCard, AlertTriangle, BellRing, Building2];

const LANDING_COPY: Record<
  Locale,
  {
    navFeatures: string;
    navHow: string;
    navFaq: string;
    openApp: string;
    badge: string;
    heroTitle: string;
    heroDesc: string;
    heroCta: string;
    heroSecondary: string;
    pills: string[];
    featuresTitle: string;
    featuresSubtitle: string;
    features: Array<{ title: string; desc: string }>;
    howTitle: string;
    steps: Array<{ step: string; title: string; desc: string }>;
    faqTitle: string;
    faqs: Array<{ q: string; a: string }>;
    footerRights: string;
    footerDevelopedBy: string;
    footerCta: string;
  }
> = {
  pt: {
    navFeatures: 'Funcionalidades',
    navHow: 'Como funciona',
    navFaq: 'FAQ',
    openApp: 'Entrar na App',
    badge: 'Segurança infantil para igrejas • PWA (PT / EN / ES)',
    heroTitle: 'Sistema de Check-in e Segurança para Ministério Infantil de Igrejas',
    heroDesc:
      'Organize a portaria, imprima etiquetas térmicas com QR Code e alertas de alergias, emita crachás digitais e notifique os pais em tempo real — tudo numa app leve e instalável em qualquer dispositivo.',
    heroCta: 'Aceder ao Lion Kids',
    heroSecondary: 'Ver funcionalidades',
    pills: [
      'Sem instalação na App Store',
      'Impressoras térmicas ZPL & Bluetooth',
      'Leitura QR por câmara ou USB',
    ],
    featuresTitle: 'Tudo o que o seu ministério infantil precisa no domingo',
    featuresSubtitle:
      'Desenhado para equipas de voluntários, pais e administradores de igreja com foco em agilidade na portaria e proteção das crianças.',
    features: [
      {
        title: 'Check-in & Check-out por QR Code',
        desc: 'Código de segurança único por culto e leitura instantânea pela câmara do telemóvel ou pistola leitora USB.',
      },
      {
        title: 'Etiquetas Térmicas 60×40mm',
        desc: 'Imprima diretamente pelo navegador, exporte ZPL para impressoras Zebra/térmicas 203 DPI ou envie via Web Bluetooth.',
      },
      {
        title: 'Crachás Digitais e Imprimíveis',
        desc: 'Crachás oficiais sem foto (privacidade de menores) com cores configuráveis por papel: Criança, Pais e Voluntários.',
      },
      {
        title: 'Alergias e Salas por Faixa Etária',
        desc: 'Destaque visual imediato de alergias na etiqueta e sugestão automática da sala ideal conforme a idade da criança.',
      },
      {
        title: 'Alertas em Tempo Real aos Pais',
        desc: 'Chame os responsáveis discretamente em caso de choro, troca de fralda ou necessidade médica com um toque.',
      },
      {
        title: 'Multi-Igreja & PWA Instalável',
        desc: 'Funciona em iOS, Android, Windows e macOS sem loja de apps, com isolamento seguro por igreja e 2FA por e-mail.',
      },
    ],
    howTitle: 'Como funciona em 3 passos',
    steps: [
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
    ],
    faqTitle: 'Perguntas Frequentes',
    faqs: [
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
    ],
    footerRights: 'Gestão e Segurança para Ministério Infantil.',
    footerDevelopedBy: 'Desenvolvido por',
    footerCta: 'Entrar / Solicitar Acesso →',
  },
  en: {
    navFeatures: 'Features',
    navHow: 'How it works',
    navFaq: 'FAQ',
    openApp: 'Open App',
    badge: 'Child safety for churches • PWA (PT / EN / ES)',
    heroTitle: 'Church Kids Check-in & Child Safety System',
    heroDesc:
      'Streamline check-in, print thermal labels with QR codes and allergy alerts, issue digital badges, and notify parents in real time — all in a fast, installable PWA for any device.',
    heroCta: 'Launch Lion Kids',
    heroSecondary: 'Explore features',
    pills: [
      'No App Store required',
      'ZPL & Bluetooth thermal printers',
      'Camera & USB QR scanning',
    ],
    featuresTitle: 'Everything your kids ministry needs on Sunday',
    featuresSubtitle:
      'Built for volunteer teams, parents, and church admins with a focus on fast check-in and child protection.',
    features: [
      {
        title: 'QR Code Check-in & Check-out',
        desc: 'Unique security code per service with instant scanning via smartphone camera or USB barcode scanner.',
      },
      {
        title: '60×40mm Thermal Labels',
        desc: 'Print directly from the browser, export ZPL for 203 DPI Zebra/thermal printers, or send via Web Bluetooth.',
      },
      {
        title: 'Digital & Printable Badges',
        desc: 'Photo-free official badges (protecting minors’ privacy) with customizable colors for Child, Parent, and Volunteer.',
      },
      {
        title: 'Allergies & Age-Based Rooms',
        desc: 'High-contrast allergy warnings on every label and automatic room suggestions based on each child’s age.',
      },
      {
        title: 'Real-Time Parent Alerts',
        desc: 'Discreetly page parents for crying, diaper change, or medical needs with a single tap.',
      },
      {
        title: 'Multi-Church & Installable PWA',
        desc: 'Runs on iOS, Android, Windows, and macOS with strict per-church isolation and optional email 2FA.',
      },
    ],
    howTitle: 'How it works in 3 steps',
    steps: [
      {
        step: '01',
        title: 'Fast Pre-Check-in',
        desc: 'Parents pre-check-in from their phones before service, or staff register visiting families in seconds.',
      },
      {
        step: '02',
        title: 'Thermal Label + QR Code',
        desc: 'Each child enters the room with a unique security code and visible allergy alerts for volunteers.',
      },
      {
        step: '03',
        title: '100% Verified Pick-up',
        desc: 'At dismissal, staff scan the parent’s receipt QR or badge to safely release the child.',
      },
    ],
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'What is Lion Kids?',
        a: 'Lion Kids is an installable web app (PWA) designed to manage church kids ministry check-in and child safety, with thermal labels, QR scanning, and parent alerts.',
      },
      {
        q: 'Does it work with thermal label printers?',
        a: 'Yes. Lion Kids supports direct browser printing (60×40mm), ZPL export for 203 DPI Zebra/thermal printers, and direct Web Bluetooth GATT printing.',
      },
      {
        q: 'Is children’s data protected?',
        a: 'Yes. Every API endpoint enforces signed HttpOnly session cookies, strict per-church tenant isolation, PBKDF2 password hashing, and optional email 2FA.',
      },
    ],
    footerRights: 'Kids Ministry Check-in & Safety.',
    footerDevelopedBy: 'Developed by',
    footerCta: 'Sign In / Request Access →',
  },
  es: {
    navFeatures: 'Funciones',
    navHow: 'Cómo funciona',
    navFaq: 'FAQ',
    openApp: 'Entrar a la App',
    badge: 'Seguridad infantil para iglesias • PWA (PT / EN / ES)',
    heroTitle: 'Sistema de Check-in y Seguridad para Ministerio Infantil',
    heroDesc:
      'Agiliza la recepción, imprime etiquetas térmicas con código QR y alertas de alergias, emite credenciales digitales y avisa a los padres en tiempo real — todo en una PWA instalable.',
    heroCta: 'Acceder a Lion Kids',
    heroSecondary: 'Ver funciones',
    pills: [
      'Sin instalación en App Store',
      'Impresoras térmicas ZPL y Bluetooth',
      'Lectura QR por cámara o USB',
    ],
    featuresTitle: 'Todo lo que tu ministerio infantil necesita el domingo',
    featuresSubtitle:
      'Diseñado para voluntarios, padres y administradores de iglesia con foco en rapidez y protección infantil.',
    features: [
      {
        title: 'Check-in y Check-out con QR',
        desc: 'Código de seguridad único por culto y lectura instantánea con cámara móvil o lector USB.',
      },
      {
        title: 'Etiquetas Térmicas 60×40mm',
        desc: 'Imprime desde el navegador, exporta ZPL para impresoras Zebra/térmicas 203 DPI o envía por Web Bluetooth.',
      },
      {
        title: 'Credenciales Digitales e Imprimibles',
        desc: 'Credenciales sin foto (privacidad de menores) con colores configurables para Niño, Padres y Voluntarios.',
      },
      {
        title: 'Alergias y Salas por Edad',
        desc: 'Aviso visual de alergias en la etiqueta y sugerencia automática de sala según la edad del niño.',
      },
      {
        title: 'Alertas en Tiempo Real a los Padres',
        desc: 'Llama a los responsables discretamente por llanto, cambio de pañal o necesidad médica con un toque.',
      },
      {
        title: 'Multi-Iglesia y PWA Instalable',
        desc: 'Funciona en iOS, Android, Windows y macOS con aislamiento seguro por iglesia y 2FA por correo.',
      },
    ],
    howTitle: 'Cómo funciona en 3 pasos',
    steps: [
      {
        step: '01',
        title: 'Pre-check-in Rápido',
        desc: 'Los padres hacen el pre-check-in desde su móvil antes del culto o recepción registra visitantes en segundos.',
      },
      {
        step: '02',
        title: 'Etiqueta Térmica + Código QR',
        desc: 'El niño entra a su sala identificado con código único y alertas de alergias visibles para el equipo.',
      },
      {
        step: '03',
        title: 'Retiro 100% Verificado',
        desc: 'Al finalizar, el equipo escanea el QR del comprobante o credencial del responsable para entregar al niño.',
      },
    ],
    faqTitle: 'Preguntas Frecuentes',
    faqs: [
      {
        q: '¿Qué es Lion Kids?',
        a: 'Lion Kids es una aplicación web instalable (PWA) creada para gestionar el check-in y la seguridad del ministerio infantil en iglesias, con etiquetas térmicas, lectura QR y alertas a padres.',
      },
      {
        q: '¿Funciona con impresoras térmicas de etiquetas?',
        a: 'Sí. Lion Kids soporta impresión directa desde el navegador (60×40mm), exportación ZPL para impresoras Zebra/térmicas 203 DPI y envío directo por Web Bluetooth GATT.',
      },
      {
        q: '¿Están protegidos los datos de los niños?',
        a: 'Sí. Todas las APIs exigen cookies de sesión HttpOnly firmadas, aislamiento por iglesia, contraseñas con PBKDF2 y autenticación en dos pasos (2FA) opcional.',
      },
    ],
    footerRights: 'Gestión y Seguridad para Ministerio Infantil.',
    footerDevelopedBy: 'Desarrollado por',
    footerCta: 'Entrar / Solicitar Acceso →',
  },
};

export function LandingView({ onOpenLogin }: LandingViewProps) {
  const { locale, setLocale } = useI18n();
  const copy = LANDING_COPY[locale];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/favicon.svg" alt="Lion Kids" className="h-9 w-9 rounded-xl shadow-xs" />
            <div>
              <span className="text-base font-black tracking-tight text-slate-900">Lion Kids</span>
              <span className="ml-2 hidden rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 sm:inline-block">
                lionkidsapp.eu
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="#funcionalidades"
              className="hidden text-xs font-semibold text-slate-600 hover:text-slate-900 md:inline"
            >
              {copy.navFeatures}
            </a>
            <a
              href="#como-funciona"
              className="hidden text-xs font-semibold text-slate-600 hover:text-slate-900 md:inline"
            >
              {copy.navHow}
            </a>
            <a
              href="#faq"
              className="hidden text-xs font-semibold text-slate-600 hover:text-slate-900 md:inline"
            >
              {copy.navFaq}
            </a>

            {/* Language Switcher */}
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5">
              <Globe className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
              {(['pt', 'en', 'es'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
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

            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600"
            >
              {copy.openApp}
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
              {copy.badge}
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl sm:leading-tight">
              {copy.heroTitle}
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg">
              {copy.heroDesc}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenLogin}
                className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3.5 text-sm font-black text-slate-950 shadow-lg transition hover:bg-amber-400"
              >
                {copy.heroCta}
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#funcionalidades"
                className="rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-slate-800"
              >
                {copy.heroSecondary}
              </a>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-400">
              {copy.pills.map((pill) => (
                <span key={pill} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" /> {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="funcionalidades" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
            {copy.featuresTitle}
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">{copy.featuresSubtitle}</p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {copy.features.map((f, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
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
            {copy.howTitle}
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {copy.steps.map((s) => (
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
          {copy.faqTitle}
        </h2>
        <div className="mt-8 space-y-4">
          {copy.faqs.map((item) => (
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
      <footer className="border-t border-slate-200 bg-slate-900 py-8 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6">
          <div className="flex flex-col items-center gap-1 sm:items-start">
            <p>
              © {new Date().getFullYear()} <strong className="text-white">Lion Kids</strong>{' '}
              (lionkidsapp.eu) — {copy.footerRights}
            </p>
            <p className="text-slate-400">
              {copy.footerDevelopedBy} <strong className="font-bold text-white">TI.ComPropósito</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="font-bold text-amber-400 hover:text-amber-300"
          >
            {copy.footerCta}
          </button>
        </div>
      </footer>
    </div>
  );
}
