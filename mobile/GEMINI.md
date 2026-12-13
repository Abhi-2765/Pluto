# GEMINI.md — Pluto: Personal Wealth Management App

> **Single-user, local-first, Android-only (APK) personal wealth management app.**  
> All financial data stays on-device. Never send user data to external servers.  
> Full screen specs & Stitch prompts live in [DESIGN.md](./DESIGN.md).

---

## 1. Tech Stack & Conventions

- **Framework:** Expo + React Native + TypeScript (`strict`)
- **Routing:** Expo Router (`src/app/` directory; thin route wrappers & `_layout.tsx` only)
- **Directory Structure:**
  - `src/screens/<feature>/` — Feature-grouped screen implementations (`*Screen.tsx`, e.g. `src/screens/home/HomeScreen.tsx`, `src/screens/transactions/TransactionsScreen.tsx`)
  - `src/components/layout/` — App shell & navigation chrome (`TopBar.tsx`, `BottomBar.tsx`, `ScreenContainer.tsx`, `MenuDrawer.tsx`, `AddButton.tsx`, `QuickAddOverlay.tsx`)
  - `src/components/ui/` — Pure presentational UI primitives (`Divider.tsx`, `GlassCard.tsx`, `SectionHeader.tsx`, `FormPrimitives.tsx`, `GlossyPrimitives.tsx`, `RuledForm.tsx`, barrel `index.ts`)
  - `src/components/finance/` — Domain-coupled financial widgets (`AmountText.tsx`, `TransactionRow.tsx`, `CategoryIcon.tsx`)
  - `src/components/<feature>/` — Feature/screen-specific components (e.g. `src/components/home/AccountChip.tsx`, `src/components/lending/GroupMembersModal.tsx`)
  - `src/hooks/context/` & `src/hooks/ui/` — Context providers & UI state hooks (barrel `src/hooks/index.ts`)
  - `src/services/` — Pure TypeScript domain & portability services (`accountsService.ts`, `lendingService.ts`, `portability/`)
  - `src/db/` — SQLite client, schema, migrations & `repositories/`
  - `src/theme/` — Design tokens (`tokens.ts`) & visual registries (`visuals.ts`)
  - `src/utils/` & `src/types/` — Pure TS utilities (`date.ts`, `ledgerMath.ts`, `addEntry.ts`, etc.) and domain-split types (`src/types/index.ts`)
- **Naming:** Simple, non-conflicting, easy-to-guess names (`PascalCase.tsx` for components, `camelCase.ts` for utilities/types, `useCamelCase.ts` for hooks; screen files match route names e.g. `invest.tsx` → `InvestScreen.tsx`).
- **Font:** `Plus Jakarta Sans` (tabular numerals for all `₹` amounts, Indian grouping e.g. `₹12,45,300`)
- **Packages:** Always install with `npx expo install <pkg>`
- **Commands:**
  - Start: `npx expo start`
  - Type check: `npx tsc --noEmit`
  - Lint: `npx expo lint`

---

## 1b. Workflow & User Preferences

- **Build Order:** UI first (with clean mock data & types), then local storage/encryption layer.
- **Code Quality:** Prioritize maintainability, reusable components, and an easy-to-navigate codebase.
- **Preference Sync:** Periodically update `GEMINI.md` / `AGENTS.md` to reflect new user preferences.

---

## 2. Storage, Backup & Security Rules

- **Local Encrypted DB:** On-device encrypted SQLite only.
- **Portable Backup:** Written periodically to a user-chosen folder (SAF) so it **survives app uninstall**.
- **Passphrase-Protected:** Encrypted with a user passphrase (not device keystore), restorable on any new Android device using `backup file + passphrase`.
- **App Lock:** Biometrics or PIN.

---

## 3. Core Features & Navigation Architecture

### Bottom Nav (5 Tabs)
1. **Home** — Net worth hero + sparkline (`1M/6M/1Y`), monthly budget progress, upcoming dues/EMIs, recent transactions, hide-balances toggle, and **Top-Bar Menu Drawer**.
2. **Transactions** — Date-grouped list, search, filters (category, account, payment method), month selector, `All / Expenses / Income / Transfers`, split transactions, receipt attachments, multi-currency, recurring auto-log/reminders.
3. **Invest** — `Portfolio / SIPs` tabs, current value + XIRR, 8px stacked allocation bar (MF, stocks, bonds, gold, silver, other), avenues, top holdings, recurring SIPs & reminders, tax-lot tracking.
4. **Plan** — `Budgets / Goals` tabs, category-wise budgets with rollover & 80%/100% alerts, savings goals, emergency fund tracker, debt payoff planner.
5. **More** — Profile strip + backup status dot, **Insights** (reports, spending trends, savings rate), **Data** (backup/restore, CSV/bank statement import, CSV/JSON export), **Security** (app lock, change PIN).

### Home Top-Bar Slide-Over Menu Drawer
- **Bank Accounts** — Balances, transaction history, statement reconciliation.
- **Credit Cards** — Linked payment method, statement/due dates, billing cycle, credit limit, utilization.
- **Loans & Installments (EMIs)** — Active loans, No-Cost EMIs, monthly EMI, paid vs remaining progress, debt-free date.
- **Lending & Splits** — Who owes you / whom you owe, partial repayments, settlement status, split groups.

---

## 4. Design Principles (Swiss + Subtle Dark Glassmorphism)

1. **90% Flat Swiss Grid, 10% Frosted Glass:** Background is dead-flat `#080808` with `1px` hairline dividers (`rgba(255,255,255,0.08)`). Only the **single Hero card**, **floating bottom nav**, **menu drawer**, and **sheets** use frosted glass.
2. **Typographic Hierarchy:** Bold `40px` tabular hero numbers, `28px` screen titles, `11px` uppercase tracked section labels.
3. **Strict Restraint:** Max 2 accent colors per screen, max 3 data points per row, `20px` stroke icons only, no filled icon circles, no card shadows, no pill clutter. Minimum `48px` touch targets.

---

## 5. Theme Template (`theme/tokens.ts`)

```ts
export const PlutoTheme = {
  colors: {
    canvas: '#080808',
    surfaceRaised: '#141416',
    surfaceHigh: '#262626',
    glassFill: 'rgba(22, 22, 24, 0.68)',
    glassDrawer: 'rgba(18, 18, 20, 0.82)',
    scrim: 'rgba(0, 0, 0, 0.60)',

    hairline: 'rgba(255, 255, 255, 0.08)',
    glassBorder: 'rgba(255, 255, 255, 0.12)',

    textPrimary: '#FFFFFF',
    textSecondary: '#8E8E8E',
    textOnGreen: '#080808',

    green: '#00E57A',   // Positive values, primary CTA, active nav
    gold: '#E8C468',    // Net worth & long-term goals only
    blue: '#2F6BFF',    // Charts & transfers only
    red: '#FF4D4D',     // Expenses, negative deltas, over-budget
    amber: '#F5A623',   // Budget warning (80%-99%)
  },

  typography: {
    fontFamily: {
      regular: 'PlusJakartaSans_400Regular',
      medium: 'PlusJakartaSans_500Medium',
      semiBold: 'PlusJakartaSans_600SemiBold',
      bold: 'PlusJakartaSans_700Bold',
    },
    hero: {
      fontSize: 40,
      lineHeight: 46,
      letterSpacing: -1.2,
      fontVariant: ['tabular-nums'] as const,
    },
    screenTitle: {
      fontSize: 28,
      lineHeight: 34,
      letterSpacing: -0.5,
    },
    sectionLabel: {
      fontSize: 11,
      lineHeight: 14,
      letterSpacing: 1.3,
      textTransform: 'uppercase' as const,
    },
    body: {
      fontSize: 16,
      lineHeight: 22,
    },
    secondary: {
      fontSize: 14,
      lineHeight: 20,
    },
    caption: {
      fontSize: 12,
      lineHeight: 16,
    },
    amount: {
      fontVariant: ['tabular-nums'] as const,
    },
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    screenPadding: 20,
    lg: 24,
    xl: 32,
    rowHeight: 56,
    minTouchTarget: 48,
  },

  radii: {
    none: 0,
    sm: 8,
    glass: 16,
    nav: 20,
    full: 9999,
  },

  glass: {
    blurIntensity: 20,
    tint: 'dark' as const,
    borderWidth: 1,
  },
} as const;

/** Format INR with Indian grouping, e.g. 1245300 -> "₹12,45,300" */
export function formatINR(amount: number, showSign = false): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString('en-IN');
  if (amount < 0) return `-₹${formatted}`;
  if (showSign && amount > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}
```
