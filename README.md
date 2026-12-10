# Lion Kids — Gestão de Ministério Infantil (Browser-Native PWA)

Aplicação **100% Browser-Native PWA** (instalável em Android, iOS e Desktop sem precisar de App Store/Google Play), construída em React + TypeScript + Vite + Tailwind CSS, pronta para deploy automático no **Cloudflare Pages** via **GitHub** e modelada desde o início para escalar como **SaaS multi-tenant** (`church_id` em todas as entidades + `schema.sql` pronto para **Cloudflare D1**).

## Os 3 Módulos

1. **App dos Pais / Responsáveis**: cadastro de filhos (com alergias e observações médicas), lista fechada de adultos autorizados para retirada, pré-check-in com sugestão automática de sala por faixa etária, comprovante digital com **Código Único de Segurança** + **QR Code** e central de notificações da sala.
2. **App da Equipe / Voluntários (Portaria e Sala)**: validação de pré-check-in, **Modo Visitante Rápido** (< 1 min), **Impressão de Etiquetas Térmicas** (impressão nativa 60×40mm, **Web Bluetooth** e exportação **ZPL** para Zebra/Elgin/Brother), botões rápidos de alerta em tempo real (com Web Notifications + atalho WhatsApp) e check-out seguro com validação de código e adulto autorizado.
3. **Painel Web (Administração)**: métricas do culto em tempo real, gestão de salas e faixas etárias (em meses), relatório de frequência com exportação CSV e configurações da igreja.

## Como Publicar no Cloudflare Pages via GitHub

### Opção 1 — Integração Nativa Cloudflare Pages (Mais Simples)
1. Crie um repositório no GitHub e faça push deste projeto:
   ```bash
   git remote add origin https://github.com/SEU_USUARIO/lion-kids.git
   git push -u origin main
   ```
2. Acesse o **Cloudflare Dashboard** → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Selecione o repositório `lion-kids` e configure:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Clique em **Save and Deploy**. Todo `git push` na branch `main` publicará automaticamente em HTTPS (requisito para PWA, Service Worker e Web Bluetooth).

### Opção 2 — Via GitHub Actions (já configurado)
O workflow `.github/workflows/deploy-cloudflare.yml` já está pronto. Basta adicionar os secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` nas configurações do repositório no GitHub.

## Evolução para SaaS Multi-Tenant (Cloudflare D1 + Pages Functions)
- O arquivo `schema.sql` contém o modelo relacional completo (`churches`, `families`, `users`, `children`, `rooms`, `checkins`, `alerts`) pronto para rodar em **Cloudflare D1** (SQLite na borda) ou **Supabase/Postgres**.
- Para evoluir do modo local-first para SaaS multi-igreja, basta adicionar endpoints em `functions/api/*` no Cloudflare Pages conectados ao D1 e autenticação (Cloudflare Access, Clerk ou Supabase Auth).

## Desenvolvimento Local
```bash
npm install
npm run dev
```
