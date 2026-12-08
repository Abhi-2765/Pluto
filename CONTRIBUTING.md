# Contributing to Pluto

Thank you for helping improve **Pluto**! This guide covers the project layout, conventions, and verification steps.

---

## 1. Local Setup

```bash
npm install
npx expo start
```

> Always use `npx expo install <package>` when adding Expo/React Native packages so SDK-compatible versions are resolved automatically.

---

## 2. Project Structure

```text
src/
├── app/            # Expo Router routes & _layout.tsx (thin wrappers only)
├── screens/        # Full screen implementations (*Screen.tsx)
├── components/
│   ├── layout/     # App shell (TopBar, BottomBar, MenuDrawer, ScreenContainer)
│   ├── ui/         # Reusable primitives (GlassCard, Divider, AmountText, etc.)
│   ├── profile/    # Insights, Backup/CSV portability, and PIN modals
│   ├── security/   # PinLockOverlay
│   └── <feature>/  # Screen-specific components (home, invest, plan, loans, etc.)
├── db/
│   ├── schema.ts   # SQLite DDL & SCHEMA_VERSION
│   ├── client.ts   # Singleton DB connection & migrations
│   └── repositories/ # Typed data access per domain
├── services/       # Data portability, encryption, and future sync adapters
├── hooks/          # React Context providers & state hooks
├── theme/          # Design tokens (PlutoTheme, formatINR)
├── types/          # Shared TypeScript interfaces (finance.ts, sync.ts)
└── utils/          # Pure helpers (ledger.ts)
```

---

## 3. Coding & Design Rules

1. **Thin Routes:** Keep `src/app/` files as thin wrappers around `src/screens/*Screen.tsx`.
2. **Design Tokens:** Use `PlutoTheme` and `formatINR()` from `src/theme/tokens.ts`—avoid hardcoded colors or unformatted currency strings.
3. **Swiss Dark Restraint:** `#080808` flat canvas, `1px` hairline dividers, `48px` minimum touch targets, max 2 accent colors per screen, and `Plus Jakarta Sans` with `tabular-nums` for amounts.
4. **Local-First Privacy:** Never send user financial data to external servers. All analytics, CSV parsing, and backup encryption must run on-device.

---

## 4. Extending for Cloud Sync

If you are building a cloud sync adapter (e.g. Supabase or a custom REST API):

1. Implement the `SyncAdapter` interface in `src/types/sync.ts`.
2. Use each record's `public_id` and `updated_at` timestamp for conflict resolution—never rely on local SQLite auto-increment `id`s across devices.
3. Keep `src/db/repositories/` as the single source of truth for UI hooks so screens remain backend-agnostic.

---

## 5. Verification Before Opening a PR

Run typechecking and linting before committing:

```bash
npx tsc --noEmit
npx expo lint
```

Keep pull requests focused, add short comments for non-obvious invariants, and describe what you tested.
