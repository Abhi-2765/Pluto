# Pluto — Local-First Personal Wealth Manager for Android

**Pluto** is a private, offline-first personal finance and wealth management Android app built with **Expo**, **React Native**, **TypeScript**, and **SQLite**. Designed for **Indian Rupee (INR)** personal finance, Pluto keeps 100% of your financial data on your device—no cloud accounts, no telemetry, and no external servers.

---

## Key Features

- **Home Dashboard:** Multi-account balance summary, hide-balances privacy toggle, and interactive daily activity calendar.
- **Transactions Ledger:** Date-grouped expenses, income, and transfers with category breakdown, spending charts, search, and filters.
- **Investments & SIPs:** Portfolio allocation across Mutual Funds, Stocks, Bonds, Gold, and Silver, plus recurring SIP tracking and transaction history.
- **Budgets & Goals (Plan):** Category-wise monthly budgets and savings goals with progress tracking.
- **Accounts, Cards, Loans & Splits:** Manage bank accounts, credit card limits & billing cycles, loan/EMI payoff schedules, and friend/group lending splits.
- **On-Device Insights:** Monthly cashflow reports, category spending trends, and savings rate tracking.
- **Encrypted Backup & Portability:** Passphrase-encrypted `.pluto` backups (SHA-256 CTR + integrity MAC), CSV/statement import, and CSV/JSON export.
- **App Lock:** 4-digit SHA-256 hashed PIN lock with automatic background locking.

---

## Tech Stack

- **Framework:** Expo SDK 58 + React Native 0.88 + TypeScript (strict)
- **Navigation:** Expo Router (`src/app/`)
- **Database:** `expo-sqlite` (WAL mode, foreign keys enforced, `public_id` UUIDs for future cloud sync)
- **Security:** `expo-crypto` (SHA-256 PIN hashing & passphrase-encrypted backups)
- **Design:** Swiss dark minimalism (`#080808` canvas, `Plus Jakarta Sans` tabular numerals, subtle frosted glass)

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** 20+
- **npm** (or **bun**)
- **Android Studio / ADB** or **Expo Go** / Android Development Build

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/abhiram27/pluto.git
cd pluto

# 2. Install dependencies
npm install

# 3. Start the Expo dev server
npx expo start
```

Press `a` in the terminal to launch on a connected Android device or emulator.

---

## Building the Android APK

Pluto is configured for **Android-only (`arm64-v8a`)** release builds with Hermes, R8 minification, and resource shrinking enabled in `app.json` and `eas.json`:

```bash
# Install EAS CLI if needed
npm install -g eas-cli

# Build a standalone installable APK (preview or production)
eas build --platform android --profile preview
```

---

## Cloud-Portability & Architecture

Pluto is local-first today and structured so a cloud backend can be added without rewriting UI screens:

- **Repositories (`src/db/repositories/`):** All SQLite queries are isolated behind typed repository functions.
- **Sync Contracts (`src/types/sync.ts`):** Every entity carries a globally unique `public_id`, `created_at`, and `updated_at`, matching the `SyncAdapter` interface (`pushChanges`, `pullChanges`, `getLastSyncAt`).
- **Portability (`src/services/dataPortability.ts`):** Full user-scoped JSON snapshot export/import and encrypted backup helpers.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) for the directory layout, coding conventions, design tokens, and verification steps before opening a pull request.

## License

MIT
