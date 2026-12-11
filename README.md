# Interseva

Interseva is a technical interview preparation platform for engineers. Users select an engineering domain, state their current comfort level, answer technical interview questions generated dynamically by Gemini, receive rubric-based scores (`0–100`) with concrete strengths, gaps, an improved example answer, and a tailored follow-up question, and track score trends and lowest-scoring topic tags across sessions.

## Tools and architecture

- **Frontend**: React 19, TypeScript, Vite, and Tailwind CSS (warm-paper design tokens defined in `src/styles/tokens.ts`).
- **Backend API**: Shared server handlers (`src/lib/apiHandlers.ts`) powering both the local/Express server (`server.ts`) and Vercel Serverless Functions (`api/questions/generate.ts` and `api/attempts/score.ts`) with request validation, 32 KB payload limits, and per-IP rate limiting.
- **AI generation & scoring**: `@google/genai` SDK isolated in `src/lib/ai-client.ts`, reading `GEMINI_API_KEY` solely from server environment variables (`process.env`). No AI keys or model credentials are bundled into browser assets.
- **Auth & persistence**: Firebase Authentication (Email/Password and Anonymous guest sessions with automatic account-upgrade linking) and Cloud Firestore, protected by strict rules in `firestore.rules`.

## Security and environment variables

- **`GEMINI_API_KEY`** (server-only secret): Required by `src/lib/ai-client.ts`. Configure this in AI Studio Secrets or Vercel Project Settings → Environment Variables (`GEMINI_API_KEY`). Never expose it via `VITE_` or client bundles.
- **`firebase-applet-config.json`** (public client config): Identifies the Firebase project and Firestore database in the browser. Data isolation is enforced on the Firebase servers via `firestore.rules`.

## Deploying to Vercel

1. Import the repository into Vercel (or run `vercel` from the project root). `vercel.json` is preconfigured for Vite (`npm run build` → `dist`), serverless function routing (`/api/*`), and SPA fallback rewrites.
2. In **Vercel → Project Settings → Environment Variables**, add `GEMINI_API_KEY` (server-side only; do not prefix with `VITE_`).
3. In **Firebase Console → Authentication → Settings → Authorized domains**, add your `*.vercel.app` deployment URL (and any custom domain) so Email/Password and Anonymous sign-in work on the hosted domain.
4. Deploy `firestore.rules` if you update any rule definitions (`firebase deploy --only firestore:rules`).

## Data model

Firestore stores application data across five top-level collections. Every timestamp field (`createdAt`) is written using Firestore `serverTimestamp()` and validated on the server.

### `profiles` (document ID is the Firebase Auth `userId`)

Stores private account metadata for each signed-in user (including anonymous guests). Only the owning user can read or modify their profile (`list` is disabled).

- `displayName` (`string`, 1–80 chars): Name shown for the user (`"Guest"` for anonymous sessions until upgraded).
- `createdAt` (`timestamp`): Server timestamp recording when the profile document was created.

### `domains` (document ID is a short domain slug)

Catalog of interview question banks, readable by any signed-in user and immutable once seeded. Starting documents are seeded for: `dsa`, `system-design`, `frontend`, `backend`, `behavioral`, `javascript`, and `python`.

- `name` (`string`, 1–80 chars): Human-readable domain title (for example, `"System Design"`).
- `description` (`string`, 1–400 chars): Short summary of what the domain tests.
- `order` (`integer`, 1–100): Sort order used when listing domains.

### `userDomainProfiles` (document ID is `{userId}_{domainSlug}`)

Tracks each user's self-assessment and calibrated skill level for a given domain. Only the owning user can read, list, create, update, or delete their documents.

- `userId` (`string`): Firebase Auth UID of the owner.
- `domainSlug` (`string`): Slug matching a document in `domains`.
- `selfRatedStatement` (`string`, 0–500 chars): User's selected baseline statement for the domain.
- `selfRatedLevel` (`"beginner" | "intermediate" | "advanced"`): Self-selected starting familiarity.
- `assessedLevel` (`"" | "beginner" | "intermediate" | "advanced"`): Derived from real attempt performance; starts as `""`.
- `createdAt` (`timestamp`): Server timestamp recording when the domain profile was created.

### `questions` (document ID is a question slug or generated ID)

Shared bank of reusable interview prompts so strong questions can be reused instead of regenerated on every session. Readable by any signed-in user and immutable once stored.

- `domainSlug` (`string`): Slug matching a document in `domains`.
- `difficulty` (`"easy" | "medium" | "hard"`): Question difficulty band.
- `questionText` (`string`, 10–4000 chars): Full interview question prompt.
- `topicTags` (`string[]`, 1–8 short strings): Specific engineering subtopics covered by the prompt.
- `generatedBy` (`"ai" | "seed"`): Whether the prompt came from the starter seed bank or AI generation.
- `createdAt` (`timestamp`): Server timestamp recording when the prompt was saved.

### `attempts` (document ID is an auto-generated ID)

Individual answers submitted by a user along with the calibrated score and structured feedback. Only the owning user can read, list, create, or delete their own attempts (`update` is disabled).

- `userId` (`string`): Firebase Auth UID of the candidate who submitted the attempt.
- `questionId` (`string`): Document ID referencing a prompt in `questions`.
- `userAnswer` (`string`, 1–10000 chars): Candidate's written response.
- `score` (`integer`, 0–100): Whole-number calibration score for the attempt.
- `feedbackSummary` (`string`, 1–1000 chars): Concise summary of how the attempt performed.
- `feedbackDetail` (`object`): Nested breakdown containing four required string fields:
  - `strengths`: What the candidate's explanation got right.
  - `gaps`: Specific edge cases, assumptions, or mechanisms that were missing.
  - `improvedAnswer`: A concrete model response one level above the candidate's answer.
  - `followUpQuestion`: Next probe an interviewer would ask based on this attempt.
- `createdAt` (`timestamp`): Server timestamp recording when the attempt was saved.
