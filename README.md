# AI-Powered Salon Management SaaS

A multi-tenant SaaS platform for hair salons. Each salon gets its own website on a subdomain or custom domain. It also gets an owner panel for bookings, point of sale and reporting, and a **Claude-powered assistant that manages the salon's Meta (Facebook/Instagram) ads**. The assistant can read campaign results and propose changes, but nothing that spends money happens until the owner approves it.

**Live:** [igncreative.com](https://igncreative.com) · **Stack:** Next.js 16 · TypeScript · Supabase (Postgres + RLS) · Claude API · Meta Marketing API · Vercel

---

## Highlights

- **Multi-tenant from the ground up.** One deployment serves every salon. The tenant is resolved from the host (`salon.igncreative.com` or the salon's own domain). Data isolation is enforced in Postgres with row-level security, not only in application code.
- **AI agent with human approval before actions.** The assistant uses a streaming tool-use loop with 11 tools.
  - Read tools answer questions with real numbers from the Meta API.
  - Write tools (change a budget, pause an ad, create a campaign, publish it) never run directly. They create an approval card that the salon owner accepts or rejects.
- **Safety in code, not in the prompt.**
  - Every action is re-validated on the server at approval time: account ownership, budget cap, write permission and a 24-hour expiry.
  - New campaigns are always created paused.
  - Publishing is a separate approval.
- **Complete salon operations.** Online booking, a tablet-friendly daily view, point of sale with split payments and discounts, expenses, staff, reports, and a PIN-protected owner area.
- **Tested.** 151 unit tests (Vitest) and end-to-end tests (Playwright). The AI and ads flow is tested end to end against a mock Meta Graph API and a mock streaming Claude API, so tests never touch a real ad account and never spend tokens.

## Features

| For | What they get |
|---|---|
| **Salon customers** | Salon website, online booking, account page, promotional spin-the-wheel |
| **Salon owner and staff** | Daily appointments, customers, POS, closing the till, services, working hours and closed days, employees, expenses, revenue reports, site content editor, custom domain setup |
| **Salon owner (ads)** | 7 and 30-day ad summary, daily spend chart, AI chat assistant, approval cards, weekly AI report every Monday |
| **Platform admin** | Salon onboarding, Meta connection approval and limits (budget cap, target location and radius), AI usage and cost per salon |

## How the AI assistant works

```mermaid
sequenceDiagram
    participant O as Salon owner
    participant R as Route handler (NDJSON stream)
    participant C as Claude API
    participant M as Meta Marketing API
    participant DB as Supabase

    O->>R: "Lower the budget of my balayage ad set"
    R->>DB: quota check, load history
    R->>C: stream (system prompt cached, salon context, tools)
    C-->>R: tool_use: update_budget
    R->>M: validate (object belongs to salon, under cap, can write)
    R->>DB: create pending action (24h TTL)
    R-->>O: approval card: "200 TL → 100 TL"
    O->>R: Approve
    R->>DB: atomic claim (pending → executing)
    R->>M: re-validate, then apply
    R->>DB: mark executed, append note to conversation
```

Implementation details:

- **Manual streaming tool loop** on the Anthropic TypeScript SDK.
  - Adaptive thinking, eager tool input streaming, with every tool input validated by Zod.
  - Parallel read tools.
  - Handles `refusal`, `max_tokens` and `pause_turn` stop reasons.
- **Prompt caching.** The system prompt is frozen and cached. Salon context goes into the conversation only when it changes, so the cached prefix stays valid. History is append-only.
- **Cost control.** Token usage is recorded per salon per month, with a monthly quota. The admin dashboard shows the estimated cost per salon (about 1.4 cents per question).
- **Approval race safety.** Approving runs a conditional `UPDATE … WHERE status = 'pending'`, so a double click or two open tabs can never apply an action twice.
- **Campaign templates** (balayage, keratin, bridal hair, holidays). Ads target women near the salon within a set radius and send messages to Instagram Direct or WhatsApp. Ad images come only from the salon's own gallery, and a failed step rolls back what was already created.

## Architecture

```
app/
  [tenant]/            salon website, booking, customer account
  [tenant]/panel/      owner and staff panel (POS, reports, ads, AI chat)
  admin/               platform admin
  api/panel/ai-chat/   streaming AI endpoint (NDJSON)
  api/internal/        Vercel Cron jobs: Meta connection health check, weekly AI reports
lib/
  ai/                  agent loop, system prompt, tools, approvals, pricing
  meta/                Graph API client, error classification, rate-limit headers, insights
  booking/ pos/ reports/ tenant/ supabase/ vercel/
supabase/migrations/   12 SQL migrations: schema, RLS policies, auth hook, RPCs
e2e/                   Playwright tests (+ e2e/meta: mock Meta and Claude server)
```

- **Authorization.**
  - A Supabase auth hook adds role claims (`is_platform_admin`, admin salon ids) to the JWT.
  - RLS policies use those claims.
  - Server-only writes go through a service-role client after an explicit access check.
- **Meta integration (agency model).**
  - Salons share their ad account and Facebook page with the platform's Business Portfolio as a partner, so salon owners never have to hand over a token.
  - A daily cron checks that access still works and marks connections as lost when it doesn't.
- **Custom domains.** These are added and verified through the Vercel API from the salon panel.

## Running locally

```bash
npm install
cp .env.local.example .env.local   # fill in Supabase, Anthropic and Meta values
npm run dev

npm test                 # unit tests (Vitest)
npm run test:e2e         # Playwright, against the local dev server
npm run test:e2e:meta    # AI and ads flow against mock Meta and Claude servers
```

Database: apply the migrations in `supabase/migrations/` in order. `supabase/seed_dev.sql` describes the test data.

## Tech

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Tailwind CSS · shadcn/ui · Zod · React Hook Form · Supabase (Postgres, Auth, RLS) · Anthropic Claude API · Meta Marketing API v23 · Vercel (Cron, Blob, Domains API) · Vitest · Playwright
