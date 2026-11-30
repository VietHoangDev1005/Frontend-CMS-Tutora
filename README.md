# Tutora (Toptutor) – Admin CMS

![CI](https://github.com/VietHoangDev1005/Frontend-CMS-Tutora/actions/workflows/ci.yml/badge.svg)

Admin dashboard for **Tutora / Toptutor**, a K-12 online tutoring platform. Staff use it to vet tutors, manage users and bookings, resolve disputes (including reviewing lesson recordings), process payouts and follow platform metrics.

> **Team project:** built by a 5-person team at FPT University HCMC (June – September 2026). This is a portfolio copy of the team repository; the full commit history is preserved. Backend: [Backend-Tutora](https://github.com/VietHoangDev1005/Backend-Tutora) · Web app: [Frontend-Tutora](https://github.com/VietHoangDev1005/Frontend-Tutora). See [My contributions](#my-contributions).

## Tech stack

| Area | Technology |
|---|---|
| Core | React 19, TypeScript, Vite |
| UI | Ant Design 6, Tailwind CSS 4, Base UI, TanStack Table, dnd-kit, Tiptap editor |
| Routing & API | React Router 7, Axios |
| Realtime | SignalR (notifications, pending-count badges) |
| Tooling | ESLint, Prettier, Vitest, GitHub Actions |

## Main features

- **Dashboard**: platform statistics and revenue overview
- **Tutor vetting**: approve or reject tutor applications and profile-update requests with a word-level diff
- **User management**: search, suspend, soft-delete users
- **Bookings & disputes**: booking list and detail, dispute handling with recorded-lesson playback and relearn options
- **Payouts & settings**: tutor payout processing, platform settings, staff permission groups

## Getting started

Requirements: Node.js 22+.

```bash
npm install
npm run dev        # local dev server
npm run build      # type-check + production build
npm test           # Vitest
```

API settings come from Vite environment variables (see `.env.example`).

## My contributions

**Nguyễn Viết Hoàng** (≈25 commits). Main areas:

- **Tutor vetting**: real diff view for pending profile updates, redesigned approval UI, sidebar pending-count badges that refresh after approve/reject
- **Disputes & session chains**: continuation / relearn tags, relearn cap, full recording-chain viewer, fixed recorded-video playback in the dispute tab
- **List UX**: filter tab and page persist when returning from detail pages (bookings, disputes, payouts)
- **Dashboard & users**: stat-card and dashboard styling, notification deep links, suspend-days input and delete-dialog fixes

To browse my commits: `git log --author="Nguyễn Viết Hoàng"`

## Team

Nguyễn Viết Hoàng · Lê Thành Công · Dương Thành Phát · Quan (haiquanng) · Khanh Le
