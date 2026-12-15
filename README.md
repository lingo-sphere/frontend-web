# LingoSphere Web Learning Platform

LingoSphere Web is the learner-facing Next.js application for English study and TOEIC preparation. It combines a learning dashboard, courses and chapter/final assessments, TOEIC practice, four-skill exercises, vocabulary and spaced repetition, grammar/IPA resources, AI assistance, community interactions, notifications and subscription tools. The backend owns identities, content, progression, grading, payments and media; this application presents those workflows and manages browser interaction/state.

The [mobile app](../frontend-mobile/README.md) uses the same learner services, while the [administration portal](../frontend-admin/README.md) authors content and reviews submissions. This web application also supplies detailed progress pages linked from mobile. All TOEIC conversions shown in the product are estimates, not official scores or a certified prediction of an official test result.

## Table of contents

- [Technology stack](#technology-stack)
- [Architecture and rendering](#architecture-and-rendering)
- [Project structure](#project-structure)
- [Pages and features](#pages-and-features)
- [Authentication and session handling](#authentication-and-session-handling)
- [API integration and server state](#api-integration-and-server-state)
- [Core learner workflows](#core-learner-workflows)
- [Interface and localization](#interface-and-localization)
- [Performance mechanisms](#performance-mechanisms)
- [Installation and environment](#installation-and-environment)
- [Commands and production](#commands-and-production)
- [Deployment and integration](#deployment-and-integration)
- [Troubleshooting](#troubleshooting)
- [Development guidelines](#development-guidelines)
- [License and verification limits](#license-and-verification-limits)

## Technology stack

Versions are declared in [package.json](package.json), with resolved dependencies in [package-lock.json](package-lock.json).

| Area | Technology | Declared version | Use |
| --- | --- | --- | --- |
| Framework | Next.js | 16.3.3 | App Router, layouts, middleware, server metadata/content and client application |
| UI runtime | React / React DOM | 19.2.8 | Interactive learner interfaces |
| Language | TypeScript | 5.9.3 | Application/API types |
| Styling | Tailwind CSS / PostCSS integration | 4.3.3 | Theme tokens, responsive utility styles |
| Components | Ant Design / Radix UI | 6.6.3 / 1.6.7 | Forms, controls, dialogs and accessible primitives |
| Server state | TanStack React Query | 5.102.8 | Query cache, mutation lifecycle and invalidation |
| Virtualization | TanStack React Virtual | 3.14.13 | Windowed rendering in relevant interfaces |
| HTTP / validation | Axios / Zod | 1.20.0 / 4.5.4 | Gateway integration and selected runtime response validation |
| Localization | i18next / react-i18next | 26.4.0 / 17.0.12 | Vietnamese and English resources |
| Google sign-in | @react-oauth/google | 0.13.5 | Client OAuth integration |
| Realtime | socket.io-client | 4.7.5 | Community chat; session validity separately uses SSE |
| Rich content | react-markdown / react-quill-new | 10.1.0 / 3.8.3 | Markdown display and rich-text editor |
| Motion | Motion | 13.1.1 | Page/tab and interface animation |
| Graphics | Three.js / ogl | 0.185.1 / 1.0.11 | Graphics used by visual components |
| Analytics | posthog-js | 1.422.5 | Conditional product/page/session tracking |

The authentication store is implemented with `useSyncExternalStore`; it is not Zustand. The current manifest does not declare React Three Fiber, Rapier, meshline or hls.js. Do not infer those integrations, physics behavior or adaptive HLS support from older README text or the presence of Three.js alone.

## Architecture and rendering

```mermaid
flowchart TD
  Router[Next App Router layouts and pages] --> Providers[Root client, query and analytics providers]
  Providers --> Guard[Persistent layout and global route guard]
  Guard --> Features[Feature pages, shared UI and hooks]
  Features --> Services[Feature API services]
  Services --> HTTP[Axios client and refresh coordination]
  HTTP --> Gateway[Backend gateway]
  Router --> Server[Server metadata, course fetches and sitemap]
  Server --> Gateway
  Gateway --> Chat[Community Socket.IO]
  Gateway --> Session[Session SSE]
```

[layout.tsx](src/app/layout.tsx) imports global styles, Next fonts, metadata and PostHog/Query/AppClient providers. App Router groups separate authentication, courses, portal, study and blog layouts without adding the parenthesized names to URLs. [PersistentLayout](src/layouts/persistent.layout.tsx) coordinates sidebar/header, mobile navigation, route protection, transitions, floating utilities and the course mini-player.

Most learner screens are client components using hooks and gateway queries. Server behavior is also implemented: the course-detail page fetches course data for metadata/structured content and checks enrollment with cookies, while sitemap fetches use one-hour revalidation. Rendering must be described per route rather than claiming that the entire portal is statically exported or that all pages use ISR. No application API Route Handler layer was found under `src/app`; browser requests primarily use the backend gateway.

## Project structure

```text
src/
  app/
    (auth)/        Login and email verification
    (courses)/     Course catalog, detail and assessment routes
    (portal)/      Dashboard, progress, account, notes and history
    (study)/       Skill practice, vocabulary, TOEIC, grammar and AI pages
    blog/          Article index/detail and layout
    about/         Public information
    privacy/       Public privacy information
    layout.tsx     Root fonts, metadata and providers
    error.tsx      Application error feedback
    not-found.tsx  Missing-page feedback
    sitemap.ts     Sitemap generation and backend content lookup
    robots.ts      Robots metadata
  components/      Shared UI, media, charts, motion, SEO and feedback
  config/          API endpoints, query defaults and site metadata
  contexts/        App layout/appearance/action state
  features/        Domain pages, components, hooks, services and types
  hooks/           Cross-feature interaction hooks
  i18n/            Translation resources and helpers
  layouts/         Persistent shell, header/sidebar and navigation
  lib/             Browser storage, refresh locks, navigation and analytics
  providers/       Root client, QueryClient and PostHog providers
  services/        Shared HTTP client
  styles/          Theme tokens and shared styles
  types/           Common API and TOEIC estimate types
  utils/           Media/content and other shared utilities
public/            Static assets
next.config.ts     Images, rewrites, build directory and app-version injection
```

## Pages and features

The current middleware and client guard allow only `/`, `/login`, `/verify-email`, `/about`, `/privacy`, `/blog` and `/blog/*` without a session. Other learner routes, **including the course catalog/detail**, are protected by that allowlist even when some underlying backend content is public. Operations also have backend enrollment, ownership, quota and plan checks.

| Route / family | Implemented purpose | Access |
| --- | --- | --- |
| `/` | Landing page with product/learning presentation | Public |
| `/about`, `/privacy` | Product and privacy information | Public |
| `/blog`, `/blog/:slug` | Article index and article content | Public |
| `/login` | Login, registration/verification and recovery UI flows | Public authentication entry; subflows are not all separate page routes |
| `/verify-email` | Email verification completion | Public authentication workflow |
| `/home` | Learner dashboard, skill/vocabulary summaries, estimated-score growth, goals, course continuation, daily activity and recommendations | Learner |
| `/progress` | Course progress, skills/vocabulary and recent-test tabs | Learner; the former Growth Charts tab has been removed |
| `/courses`, `/courses/:courseId` | Course discovery and alternate course route entry | Learner under current route guards |
| `/course/:courseId` | Canonical course detail/learning workspace, curriculum, lesson playback, notes/Q&A and enrollment actions | Learner; enrolled content rules apply |
| `/course/:courseId/exam` | Chapter/final course assessment sessions | Learner plus enrollment/session rules |
| `/placement-test` | Entry assessment flow | Learner |
| `/toeic`, `/toeic/exam/:examId` | TOEIC selection and timed attempts, answer synchronization and results | Learner plus attempt rules |
| `/exam-history`, `/exam-history/:attemptId` | Course/TOEIC history, answers, feedback and grading states | Learner plus ownership |
| `/practice`, `/practice/mistakes` | Skill-practice entry and mistake notebook/remediation | Learner |
| `/listening`, `/reading` | Listening Parts 1–4/dictation and reading practice | Learner |
| `/speaking`, `/speaking/*` | Speaking workspace, dialogue/recording and result routes | Learner; microphone and quota requirements |
| `/writing`, `/writing/*` | Writing exercises/workspace, submission, results and review | Learner; grading/review state applies |
| `/grammar`, `/grammar/handbook/:slug`, `/ipa` | Grammar exercises/theory, handbook content and pronunciation/IPA resources | Learner |
| `/vocabulary`, `/topics`, `/public-decks` | Vocabulary hub, topic exploration and public deck discovery | Learner |
| `/vocabulary/learn/:deckId`, `/vocabulary/notebook`, `/vocabulary/wrong-words` | Learning/review sessions, saved vocabulary and wrong-word tracking | Learner plus deck/session rules |
| `/ai-learning`, `/translate` | AI learning/chat assistance and translation/history | Learner plus plan/quota restrictions |
| `/cart` | Course selections and enrollment/purchase-related actions | Learner |
| `/notifications` | Notification inbox, read/pin/delete and related navigation | Learner |
| `/profile`, `/settings`, `/notes` | Profile/account preferences, subscription UI and personal notes | Learner |
| `/leaderboard` | Learner ranking and gamification presentation | Learner |
| `/forbidden` | Access-denied feedback | Route guard applies |

Community and subscription/upgrade interactions are also available through feature components, dialogs and floating utilities; a feature directory does not necessarily correspond to a standalone `/community` or `/upgrade` App Router page. [course.url.ts](src/features/courses/lib/course.url.ts) constructs canonical `/course/<slug>-c<id>.html` values and extracts identifiers for routing; the product UI uses names rather than presenting those technical identifiers as labels.

## Authentication and session handling

[auth.store.ts](src/features/auth/store/auth.store.ts) is a custom subscribable store holding authenticated user, loading/error and kickout state. [auth.service.ts](src/features/auth/services/auth.service.ts) implements password/social login, registration, verification, password recovery/reset/change, account and logout flows. Google login uses the configured browser client ID; ADMIN accounts are redirected to the configured administration URL by the client guard.

There are two frontend route checks:

1. [middleware.ts](src/middleware.ts) examines access/refresh cookies and token payload expiry, preserving a `returnUrl` when redirecting. It does **not** cryptographically verify the JWT signature or prove the session is still active.
2. [GlobalRouteGuard](src/components/auth/global.route.guard.tsx) and [AppClientProvider](src/providers/app.client.provider.tsx) coordinate hydration, current authentication state and backend verification.

The backend gateway remains the security boundary: it verifies tokens, current identity, session state, roles and domain access. A locally decoded token or browser flag is not authorization.

Remember-me controls localStorage/sessionStorage for access/user state. Client code also writes browser-readable learner token cookies so route handling can see them; the gateway separately sets HTTP-only `web_refresh_token` using `x-client-app: web`. This is not an exclusively HTTP-only-token design. Avoid logging/exposing either storage mechanism, and consider XSS and cookie scope when operating the application.

The client coordinates refreshes across pending requests/tabs, refreshes eligible 401s once and handles invalid credentials, suspended accounts and other-device termination differently. AppClientProvider subscribes to session SSE, storage/browser events and email-verification broadcasts, then clears relevant state and shows session feedback when needed. Web and mobile learner sessions share the backend learner session scope, while staff sessions have a separate scope.

## API integration and server state

[api.config.ts](src/config/api.config.ts) centralizes gateway endpoints and a 120-second default request timeout. [api.client.ts](src/services/api.client.ts) configures Axios with credentials, `x-client-app: web`, bearer access tokens and correlation IDs. Feature services use its envelope/pagination parsing and selected Zod schemas; loading/error/field feedback belongs to the consuming hooks/components.

Business routes are rooted at the gateway origin (`/auth`, `/courses`, `/exams`, `/practice`, `/progress`, etc.). `next.config.ts` has explicit `/api/:path*` and `/media/:path*` rewrites to the same paths on the gateway; these rewrites do not invent a global `/api` prefix for `/auth` or `/courses`. Most configured Axios calls go directly to `NEXT_PUBLIC_API_BASE_URL`, so credentialed backend CORS must allow the web origin.

[query.config.ts](src/config/query.config.ts) creates a fresh client on the server and a singleton browser client. Defaults are 60-second stale time and 10-minute garbage collection; authentication/permission errors are not retried, 502/503/504 errors can retry up to three times, and other errors retry once with capped backoff. Focus refetching is disabled globally; features can override defaults and explicitly invalidate affected keys after mutations.

Community chat uses Socket.IO and gateway `/socket.io` transport. Session invalidation uses SSE with a token-bearing stream URL; reverse proxies/logging need appropriate handling. Most other dashboard/inbox/grade updates rely on query invalidation, polling or refresh rather than universal socket broadcasts.

## Core learner workflows

### Courses and chapter/final assessments

The learner browses an enrolled course, opens lessons, watches media, records completion and interacts with notes/Q&A. Starting a chapter/final assessment creates or resumes a backend timed session with a snapshot. Answer synchronization, submission and pending speaking/writing work are server-backed; expiration and chapter unlocks are not determined only by browser state. Results and review history show objective answers, feedback, teacher adjustments and available submitted media through backend-managed URLs.

### Dashboard and score interpretation

The growth card distinguishes **internal exam scores /100**, **estimated chapter TOEIC scores** and **estimated final TOEIC scores**. It supports course/2-skill/4-skill filtering, short chart labels and per-attempt comparison tables. Four-skill estimates keep **L&R /990**, **Speaking /200** and **Writing /200** on their own scales. Missing estimates remain missing; an ungraded submission is not a zero. The goal panel shows target distance and course completion, while the continuation panel links unfinished courses.

The backend's `APP_TOEIC_TABLE_V1` converts normalized Listening/Reading accuracy through separate tables and maps Speaking/Writing scores to increments of ten out of 200. Internal course pass/fail still uses the assessment threshold. These are application reference estimates, not an official TOEIC conversion guarantee.

### TOEIC and skill practice

TOEIC pages manage server attempts, answer navigation, timers, audio and result/history views. Practice modules cover grammar, reading, listening/dictation, speaking and writing, with drafts/session continuation and targeted error review where implemented. Browser speaking uses microphone capture/recording APIs; denied permissions, unsupported formats and failed uploads require actual error handling. Speaking/writing grading can remain asynchronous or require review, so status and feedback are distinct from submission acknowledgement.

### Vocabulary and AI

Vocabulary features combine lookup, topics/decks, saved meanings/examples, wrong-word tracking and backend learning/review sessions. SRS/mastery is backend state; a browser cache is not a complete offline review engine. AI chat/learning and translation use backend-managed quotas/provider integrations. User input and received feedback must respect loading, error and quota states.

### Subscriptions and notifications

Upgrade/settings dialogs create backend payment orders and display payment instructions/status. Entitlements depend on backend reconciliation rather than the presence of a QR image. In-app notifications provide read/pin/delete and navigation actions; preferences are synchronized with backend settings. Administrative broadcasts and provider/payment credentials stay on the backend.

## Interface and localization

Tailwind tokens in [tokens.css](src/styles/tokens.css), application context, custom shared primitives, Radix and Ant Design form the interface. The persistent shell supports responsive sidebar/mobile sheet behavior, light/dark theme, skeletons, toasts, empty/error states and page/tab transitions. Media controls, mini-player, floating assistance and chart tooltips are shared UI elements. Native browser focus/ARIA and Radix primitives are used where implemented, but no audited accessibility standard is claimed.

[i18n.config.ts](src/i18n/i18n.config.ts) supports Vietnamese and English with Vietnamese fallback. The main `translation` bundles are supplemented by [ui.text.ts](src/i18n/ui.text.ts), whose `ui` namespace uses Vietnamese source sentences and [ui.en.json](src/i18n/ui.en.json). Stored language is restored client-side; settings synchronization, Ant Design and dayjs locales follow the selected language. Date/number formatting is done by locale helpers and feature-specific Intl/dayjs code rather than one universal global formatter.

Update matching resources and interpolation placeholders together, call the relevant language subscription hook in components, and run `npm run i18n:check`. Some components still use explicit Vietnamese/English text branches; not every label is a JSON key.

## Performance mechanisms

Implemented techniques include query caching/invalidation, selected memoized calculations, lazy/dynamic imports for heavy client components and dialogs, Suspense/skeleton states, virtualized interfaces where used, list pagination, Next Image remote-host configuration, persistent layout state and selective server-fetch revalidation. `next/font/google` loads Inter/Newsreader through the Next font pipeline. Course metadata and sitemap use server-side fetches; this does not imply every page has the same cache policy.

No measured latency, bundle-size, throughput, Web Vitals result or test-coverage percentage is established by these code patterns. Course playback currently uses browser video controls/components; the README does not claim an hls.js-based adaptive player.

## Installation and environment

Use npm and the lock file. The installed Next package requires Node `>=20.9.0`; CI selects Node 20 without a minor pin. The application has no separate engines field. Ensure your chosen runtime satisfies all locked dependencies rather than assuming any older Node 20 build is suitable.

```bash
npm ci --legacy-peer-deps
```

Copy the sample to a local environment file:

```powershell
Copy-Item .env.example .env.local
```

On macOS/Linux use `cp .env.example .env.local`. Avoid creating competing environment files with contradictory settings.

| Variable | Required / default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Required for a working learner API; no client config default | Gateway origin, for example `http://localhost:8080` if your gateway uses that port. Some server metadata/sitemap fetches have a production-origin fallback, which is not a substitute for configuring the client. |
| `NEXT_PUBLIC_ADMIN_WEB_URL` | Required for administrator redirection; no default | Administration portal origin. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Required for Google sign-in; no default | Browser OAuth client ID, not a client secret. |
| `NEXT_PUBLIC_POSTHOG_KEY` | Optional; absent key skips initialization | Publishable analytics project key. |
| `NEXT_PUBLIC_POSTHOG_HOST` | Optional value passed to SDK; no app-level fallback | Analytics ingestion endpoint. |
| `NEXT_PUBLIC_APP_URL` | Optional; defaults to the site configuration's learner production origin | Canonical metadata/site URL; used outside the sample env file. |
| `NEXT_PUBLIC_APP_VERSION` | Injected from package version by next.config.ts | UI/runtime version metadata; do not maintain a separate arbitrary value. |
| `NEXT_DIST_DIR` | Optional; `.next` | Server build output/cache directory. |
| `NODE_ENV` | Managed by Next commands | Development/production behavior; do not set a misleading custom mode. |
| `PORT` | Listed in the sample; npm dev/start scripts explicitly pass `-p 5174` | A sample assignment does not override the explicit CLI port. |

All `NEXT_PUBLIC_*` settings are client-visible and build-time bundled. Never add MongoDB passwords, provider secret keys, R2 write credentials or `INTERNAL_GATEWAY_SECRET`. Rebuild production output after changing public settings. Analytics configuration includes input masking, but that alone is not proof that every user interaction/content field is excluded from capture; review tracking before enabling it for a deployment.

Start backend dependencies/services and gateway before learner workflows, then:

```bash
npm run dev
```

Open `http://localhost:5174`. Use a verified learner account, or register through `/login`. Google login, email verification, media playback, AI and payment flows additionally require their backend/provider configuration.

## Commands and production

| Command | Actual behavior |
| --- | --- |
| `npm run dev` | `next dev -p 5174`. |
| `npm run build` | `next build`; may need build-time backend/font network access for applicable routes/assets. |
| `npm start` | `next start -p 5174`; requires an existing successful production build. |
| `npm run lint` | ESLint CLI, not the removed `next lint` command. |
| `npm run i18n:check` | Translation/resource/placeholder consistency checks. |

There is no separate preview or automated test script. Use `npm start` to inspect a production build. The configuration does not enable static export or standalone output, so do not deploy only a static `dist/` directory as if this were the Vite administration app.

## Deployment and integration

[vercel.json](vercel.json) configures build filtering for `main`/`develop`; the file does not prove a live deployment or set every hosting parameter. [.github/workflows/ci.yml](.github/workflows/ci.yml) installs and builds on Node 20 and supplies selected public environment settings. It does not perform a complete self-hosted deployment. There is no application Dockerfile in this repository.

For a Node deployment, install/build with appropriate configuration, retain the required Next build/runtime assets and run `npm start` behind the selected hosting/proxy layer. On Vercel use its Next.js integration with matching build environment values. Forward configured rewrite routes, configure backend credentialed CORS, preserve session SSE and community WebSocket upgrades, and serve the learner origin securely for microphone capture. Add any new optimized-image host to the configured remote patterns through a reviewed code change; current allowed hosts are explicitly listed in [next.config.ts](next.config.ts).

`agentRules: false` disables Next's automatic generation of AI instruction Markdown files. There is no reason to generate those files as part of ordinary application setup.

The [backend](../backend/README.md) starts infrastructure/discovery/domain services and exposes the gateway. The [admin](../frontend-admin/README.md) app manages the same content/roles/reviews; the [mobile](../frontend-mobile/README.md) app uses native screens against the same learner services. These applications share server entities, not React contexts or browser storage. Start them independently when testing only one frontend.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Browser reports connection refused on 5174 | Ensure the web dev/production process is actually running. Parent workspace output can continue even if the FE-WEB process failed. |
| `EADDRINUSE` or a Next dev lock error | A second process may already own 5174 or the same build directory. Inspect and stop only the intended old instance; avoid starting another copy beside the parent workspace command. |
| API returns 404 or requests hit the wrong origin | Check gateway base URL and the absence of a universal `/api` prefix. `/api` rewrites do not proxy every business path. |
| Login redirects loop | Inspect access/refresh cookie scope, remember-me browser state, `web_refresh_token`, API availability and current-session verification. Middleware payload decoding alone is not proof of a valid account. |
| Course pages redirect before content is shown | The current public allowlist does not include `/courses` or `/course`; this is current route-guard behavior. |
| ADMIN cannot use learner pages | Configure `NEXT_PUBLIC_ADMIN_WEB_URL` and use the administration portal for staff operations. |
| Microphone cannot start | Check browser permission, supported MediaRecorder/audio format and secure-context requirements; then inspect upload/provider failures separately. |
| Estimates differ from internal exam points | `/100` is the internal assessment score; L&R /990 and S/W /200 are separately converted estimates. Pending/missing skills must not be displayed as final zeroes. |
| Media image/video is missing | Check returned/signed URLs, remote-image allowlist, R2/media lifecycle state and backend access. |
| Build cannot load fonts or backend metadata | Inspect build network access and route fetch behavior; do not assume all compilation is offline. |
| Translation or theme is stale | Verify the selected language/theme, matching resources, client hydration and settings synchronization; rerun localization checks. |

The parent workspace `npm run dev` is Windows-specific: it opens mobile through `cmd /c start`, then launches backend/web/admin concurrently. Keep that terminal running and inspect its individual FE-WEB logs. On other operating systems use each application's own commands.

## Development guidelines

Use existing feature services/query keys, shared HTTP errors and navigation helpers. Preserve client/server boundaries, SSR-safe browser access, token refresh coordination and session cleanup. Keep scoring logic on the backend and display reference estimates explicitly. Add user-facing labels to the appropriate language resources and avoid rendering raw database identifiers as headings. Keep temporary verification artifacts out of commits and do not create unrelated instruction/report files when updating application documentation.

## License and verification limits

This application includes an [MIT license](LICENSE). That does not establish licensing for sibling repositories or hosted providers.

Documentation is based on source/configuration and dependency inspection. It does not certify production uptime, third-party account configuration, payment settlement, browser/device compatibility, accessibility conformance, performance or test coverage. Configured features and code paths are distinguished from operational guarantees; backend/provider credentials and live deployment state must be checked in the target environment.
