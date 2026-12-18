# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep each capability in a small React route component and use a shared fetch helper. Render explicit loading, empty, success, and API-error states. The browser will call relative `/api` paths so Vite can proxy requests to Express.
- Logic tier decision: Keep Express routes thin and put validation and aggregation behavior in [octofitService.ts](../octofit-tracker/backend/src/services/octofitService.ts). Return deliberate `400`/`404` errors for invalid or missing resources and preserve the existing JSON response envelopes.
- Data tier decision: Use Mongoose schemas with required fields and references for users, teams, activities, and workouts. Seed only stable demo records with upserts, preserve unrelated records, and make repeated seeding idempotent.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and positive `minutes`; verify that both ObjectIds are valid and that the referenced user and team exist. Store `points` as `minutes` and set `occurredAt` to the current time.
- Team management approach: Require `name` and `mascot`, default `members` to an empty array, and accept existing user ObjectIds for team members. Return the team and its member IDs in the API response.
- Leaderboard approach: Aggregate activity `points` by team, sort totals from highest to lowest, and assign one-based ranks. Use the team name in each returned leaderboard entry.
- Workout suggestions approach: Resolve the user by email. If the user is missing, return `404`. Match the user's fitness goal or recent activity type to a workout focus, include a reason explaining the match, and return no suggestions when there is no usable workout.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Start here. Failures mean a Mongoose schema, validator, reference, or seed behavior is incomplete. Fix the data tier before changing API behavior.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Run after the data contract passes. Failures here mean Express request validation, existing-resource checks, leaderboard aggregation, or workout recommendation logic is incomplete.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Run after the API contract passes. Failures here mean route components, API requests, loading/empty/error states, or rendered data do not match the presentation contract.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after API tests pass. A failure means backend TypeScript types or exports do not compile.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run after frontend tests pass. A failure means React/TypeScript or Vite integration does not compile or bundle.

Run the tiers in this order: data tests -> API tests -> frontend tests -> backend build -> frontend build. Rerun the smallest affected test after each implementation change, and rerun the complete sequence before the implementation is complete.
