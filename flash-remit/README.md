# Flash Remit

Expo + React Native Android starter for the Flash Remit application.

## Included

- Expo / React Native with TypeScript
- Android application ID: `com.flashremit.app`
- Supabase email sign-up and sign-in starter
- Persistent Supabase Auth session on native devices
- `.env.example` for local configuration

## Requirements

- Node.js LTS
- npm
- Expo Go for a quick device preview, or an Android emulator / Android device
- A Supabase project

## Run locally

1. Extract this ZIP.
2. Open a terminal in the `flash-remit` folder.
3. Install packages:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. In Supabase, open your project settings and copy the **Project URL** and **publishable key** into `.env`. The URL is already filled in for the configured project; add the publishable key.
6. Start Expo:

   ```bash
   npx expo start
   ```

   Press `a` to launch an available Android emulator, or scan the QR code with Expo Go if supported by the installed SDK.

If Expo reports dependency mismatches, run:

```bash
npx expo install --fix
```

Then restart Expo with a cleared cache:

```bash
npx expo start -c
```

## Supabase security

- Use only the Supabase **publishable** key in the mobile app.
- Never place a `service_role` key or secret key in this app, in GitHub, or in any `EXPO_PUBLIC_*` variable.
- Do not commit your `.env` file.
- Before adding user-specific database tables, enable Row Level Security (RLS) and write policies that restrict each user's rows to their authenticated identity.

## Important: money-transfer readiness

This is only a development starter. It does not move money, quote live exchange rates, or connect to payout providers. Before handling real funds, Flash Remit needs the appropriate licenses and regulated partners for each corridor, plus KYC/AML and sanctions screening, fraud controls, reconciliation, security review, and operational support. Develop with provider sandboxes and test data until those requirements are met.

## Deployment

No Vercel configuration or deployment is included. Android builds can be configured later with Expo Application Services (EAS) or another Android build pipeline.
