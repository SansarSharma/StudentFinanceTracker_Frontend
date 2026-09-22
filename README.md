# StudentFinanceTracker — Frontend

The Angular web client of **StudentFinanceTracker**, a personal finance tracker for students. Students keep
worksheets of expenses, gains and net-zero movements, see analytics and charts by period and category, and
import or export worksheets as CSV. Administrators get a separate console for moderating accounts, managing
admins and monitoring activity.

**Live site:** https://studentfinancetracker.onrender.com

The backend (a Spring Boot REST API) is a **separate repository**:
[StudentFinanceTracker_Backend](https://github.com/SansarSharma/StudentFinanceTracker_Backend). It owns all data,
all calculation and all security. This app only sends what the user enters and displays what the backend returns:
every total, balance and chart series comes from the API.

The live backend runs on a free hosting tier that sleeps after about 15 idle minutes and takes a minute or two to
wake. Signed-out visitors land on a welcome page that checks the backend's health endpoint, says plainly whether
it is checking, waking up, online, missing its database or unreachable, and enables Log in and Create account once
it is online.

## Stack

- Angular 19.2 (standalone components, signals, functional guards and interceptors)
- TypeScript 5.7, RxJS 7.8
- Chart.js 4
- Karma + Jasmine for unit tests

## Prerequisites

- Node.js 20.11+ or 22+ (the versions Angular 19 supports) and npm
- The StudentFinanceTracker backend running locally on port 8080 (see
  [its repository](https://github.com/SansarSharma/StudentFinanceTracker_Backend))
- Google Chrome, for running the unit tests headless

## Setup

```bash
npm ci
ng serve
```

Open `http://localhost:4200/`. In development the app calls the backend directly at `http://localhost:8080`;
the backend's CORS setting allows `http://localhost:4200` by default, so no proxy is needed.

Use `npx ng …` instead of `ng …` if the Angular CLI isn't installed globally.

## Environments

The backend URL comes from `src/environments`:

| File | Used by | `apiBaseUrl` |
|---|---|---|
| `environment.development.ts` | `ng serve`, `ng build --configuration development` | `http://localhost:8080` |
| `environment.ts` | `ng build` (production) | `https://studentfinancetracker-backend.onrender.com` |

`apiBaseUrl` is the backend's public origin (scheme and host, no trailing slash). It is baked into the bundle at
build time, so pointing a build at another backend means editing `src/environments/environment.ts` and rebuilding.

The backend allows exactly one CORS origin, so its `CORS_ALLOWED_ORIGIN` must be set to the frontend's
production origin, `https://studentfinancetracker.onrender.com`.

## Build and deploy

```bash
ng build
```

The output is a static site in `dist/student-finance-tracker-frontend/browser`. Serve it from any static host.

The app uses client-side routing, so the host must answer **every unknown path with `index.html`** (an SPA
fallback). Without it, a deep link or a refresh on a page such as `/worksheet/12` returns the host's 404 instead
of the app.

`src/index.html` carries link-preview tags (Open Graph and Twitter) whose page and image URLs must be absolute.
They point at the production origin, `https://studentfinancetracker.onrender.com`, so shared links show the
preview image (`public/og-image.png`, 1200×630). A deployment under another origin must change them too.

Deploy the backend first, then the frontend, then check that sign-in works end to end.

## Tests

```bash
ng test                                         # watch mode in a browser
ng test --watch=false --browsers=ChromeHeadless # single headless run, as in CI
```

Specs sit next to the code they test (`*.spec.ts`). They cover the interceptors, the session and server-status
stores, the route guards, every facade, the CSV adapter, the admin moderation page, the welcome page, the money
pipe and the registration username rule. Facades are tested against fake gateways; HTTP code uses Angular's `HttpTestingController`.

## Project structure

```
src/app/
├── Core/          HTTP plumbing (API base URL, ApiError, auth and error interceptors), session stores, guards
├── Enums/         the backend's vocabularies (categories, transaction types, states, groupings)
├── DataToObject/  request and response types, exactly as they appear on the wire
├── Client/        one gateway (abstract port) and one HTTP adapter per backend resource
├── Features/      pages and the facades that orchestrate them, one folder per feature
└── Shared/        presentational components and pipes
```

Two rules hold throughout: the frontend calculates nothing, and identity is the token (the app never sends a
user id; the backend knows who is calling from the JWT).
