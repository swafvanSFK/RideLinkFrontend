# RideLink

Private group riding application for India, built with **Expo (SDK 58 / React Native 0.88)**, **NestJS**, **PostgreSQL (Prisma)**, and **Socket.IO**.

Friends travelling in separate motorcycles or cars can create a private trip, share an invite code, gather in the trip lobby, start the ride, see each other's live GPS locations on a shared group map, and stop sharing automatically when the lead rider ends the trip.

---

## Project Architecture

### Mobile (`src/`)
- `src/app/` — Expo Router screens (`(tabs)/index.tsx`, `(tabs)/map.tsx`, `(tabs)/profile.tsx`, `trip/create.tsx`, `trip/join.tsx`, `trip/[id].tsx`)
- `src/components/ui/` & `src/components/layout/` — Reusable Forest Green + Lime + Warm Light UI primitives (`Button`, `Card`, `Badge`, `Input`, `StateBanner`, `ScreenContainer`)
- `src/features/trips/` — TanStack Query hooks, Socket.IO real-time sync (`useTripRealtimeSync`), `TripCard`, `MemberList`, `RoutePlannerCard`
- `src/features/location/` — Foreground (`watchPositionAsync`) + background (`TaskManager.defineTask` + `startLocationUpdatesAsync`) GPS sharing
- `src/features/map/` — `GroupMapView`, `PlannedRouteLayer`, India destination presets, and a separate `navigation/navigationAdapter.ts` boundary for Google Navigation SDK
- `src/features/profile/` — Local rider identity (`displayName`, `defaultVehicleType`, generated `userId`)
- `src/stores/` — Zustand app state (`useAppStore`)
- `src/services/` — Typed REST API client (`api.ts`), Socket.IO singleton (`socket.ts`), QueryClient (`queryClient.ts`)
- `src/theme/` & `src/types/` — Design tokens and shared TypeScript models

### Backend (`backend/src/`)
- `prisma/schema.prisma` — PostgreSQL schema (`Trip`, `TripMember`, `LiveLocation`)
- `trips/` — Create trip, list trips, lookup by invite code, start/end trip, update planned route
- `members/` — Join trip by invite code, list active members, leave trip
- `locations/` — Upsert latest location during active trip; live locations are deleted when a member leaves or when the lead ends the trip
- `realtime/` — Socket.IO gateway (`trip:join`, `trip:leave`, `location:update`, `trip:started`, `trip:ended`, `member:joined`, `member:left`, `route:updated`)

---

## Local Setup

### 1. Environment Variables
Copy the example environment files and update values for your machine:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

> **Physical device tip:** When testing on two real phones on the same Wi-Fi, set `EXPO_PUBLIC_API_URL` and `EXPO_PUBLIC_SOCKET_URL` in `.env` to `http://<YOUR_PC_LAN_IP>:3001`.

### 2. PostgreSQL Setup
Start PostgreSQL using Docker Compose (or use your own local PostgreSQL instance):

```bash
docker compose up -d
```

Push the Prisma schema and generate the Prisma client:

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
```

### 3. Backend Startup

```bash
cd backend
npm run start:dev
```

The NestJS server listens on `http://0.0.0.0:3001` (health check: `GET /health`).

### 4. Mobile Startup

From the repository root:

```bash
npm install
npx expo start
```

- **Foreground location sharing** works in Expo Go and development builds.
- **Background location sharing** (`expo-location` + `expo-task-manager`) requires an **EAS development build** (not supported in Expo Go).

---

## EAS Build Commands

`eas.json` includes `development`, `preview`, and `production` profiles:

```bash
# Development build (required for background location & native modules)
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile development --platform ios

# Internal preview build
npx eas-cli@latest build --profile preview --platform android

# Production build
npx eas-cli@latest build --profile production --platform all
```

---

## Verification Commands

```bash
# Mobile TypeScript & ESLint
npx tsc --noEmit
npx expo lint

# Backend TypeScript & NestJS build
cd backend
npm run typecheck
npm run build
```

---

## Current Feature Limitations & Next Steps

1. **Turn-by-Turn Navigation (`@googlemaps/react-native-navigation-sdk`):**
   - Planned route sharing (`PlannedRouteLayer.tsx`) and turn-by-turn navigation (`navigationAdapter.ts`) are intentionally separated.
   - `@googlemaps/react-native-navigation-sdk` is compatible with React Native 0.88 / New Architecture, but requires:
     - `expo-build-properties` overriding Android `kotlinVersion` to `2.3.21+`
     - A Google Cloud API key authorized for **Navigation SDK**, **Maps SDK for Android**, and **Maps SDK for iOS**
     - An EAS development build (`eas build --profile development`)
2. **Route Polylines:**
   - Currently builds a direct origin-to-destination planned route polyline without calling Google Directions API (no API key required for basic testing).
3. **Authentication:**
   - Uses a lightweight local rider profile (`userId` + editable display name) stored in `AsyncStorage` so two devices can join and test immediately without sign-up friction.
