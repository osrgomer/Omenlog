# OmenLog

OmenLog is a web app for exploring folklore, superstitions, and everyday omens. Users can search omen scenarios, combine multiple events, decode custom scenarios, and keep a personal omen diary.

The main application is served from `index.html`.

## Why I made it

When something strange happens, folklore searches are scattered across different sites, and I have no easy way to compare explanations or remember what I saw. OmenLog brings those readings together and gives me one place to explore them and keep a diary.

## How AI was used

I used AI tools to help draft and review code, troubleshoot bugs, and refine some of the wording. I tested the features and edited the suggestions; AI assisted with development, but the project is built around my own interest in folklore and the problem I wanted to solve.

## Features

- Explore omen meanings and cultural folklore.
- Search and filter omen scenarios.
- Interpret combinations of multiple omens.
- Discover a Mystic Type and guide a life through the Omen Quest.
- Optionally get folklore recommendations for your approximate area.
- Create an account with Firebase Authentication.
- Sign in and out with persistent sessions.
- Save, view, and delete personal diary entries.
- Store diary data securely in Cloud Firestore.
- Real-time analytics, session replays, and telemetry with PostHog.
- Light and dark themes.
- Responsive desktop and mobile layout.

## Project files

- `index.html` - Main OmenLog application.
- `login.html` - Firebase email/password sign-in page.
- `register.html` - Firebase account registration page.
- `profile.html` - Authenticated profile and account settings page.
- `personality.html` - Mystical personality test & profile results.
- `chat.html` - Community mystical discussions and chat.
- `admin.html` - Real-time admin control panel & PostHog monitoring hub.
- `banned.html` - Banned user landing page.
- `scenarios.json` - Comprehensive catalog of folklore scenarios, categories, descriptions, and tags.
- `location.js` - Optional location consent and nearby folklore context.
- `api/decode.js` - Secure Vercel serverless endpoint for Gemini/OpenRouter AI decoding with PostHog telemetry.
- `firestore.rules` - Security rules for private user diary data.
- `firebase.json` - Firebase CLI configuration.
- `.firebaserc` - Default Firebase project configuration.
- `.gitignore` - Ignored local, generated, and secret files.

## Firebase setup

The app uses Firebase project `omenlog-2111c`.

In Firebase Console, enable:

1. Authentication → Sign-in method → Email/Password
2. Firestore Database

Firestore entries are stored under:

```text
users/{userId}/diary/{entryId}
```

The rules only allow an authenticated user to read and write documents under their own user ID.

## Optional location recommendations

The homepage asks before requesting browser location. If allowed, OmenLog sends the coordinates once to OpenStreetMap Nominatim to look up an approximate area, then stores only the resulting city, region, and country in the browser. Region and country are used for reach analytics; the approximate area is sent to the AI decoder only when a decoder is used. Location is optional and can be removed from this browser with the homepage's Location & privacy settings.

To deploy Firestore rules:

```powershell
firebase deploy --only firestore:rules
```

## Run locally

Because this is a static web app, it can be opened directly in a browser. A local server is recommended for Firebase authentication:

```powershell
firebase serve
```

You can also use any static server or preview server.

## Deploy with Vercel

From the project directory:

```powershell
vercel
```

For production deployment:

```powershell
vercel --prod
```

Add the deployed Vercel domain to Firebase Authentication → Settings → Authorized domains.

### AI decoding

The AI decoder uses the Vercel serverless function at `/api/decode` and OpenRouter. Never put the OpenRouter key in HTML or commit it to Git.

In Vercel project settings, add the environment variable `OPENROUTER_API_KEY` for Preview and Production deployments. Optionally add `OPENROUTER_MODEL` to select a model; it defaults to `openai/gpt-4o-mini`. Redeploy after saving the variables.

For local Vercel testing, use a local `.env` file:

```text
OPENROUTER_API_KEY=your-key-here
```

`.env` files are ignored by Git.

## PostHog Analytics & Telemetry

OmenLog integrates **[PostHog](https://posthog.com)** for comprehensive product analytics, session replays, and AI telemetry.

### Configuration

- **PostHog Cloud Host:** EU Cloud (`https://eu.i.posthog.com`)
- **Project API Key:** `phc_yAdEGEPxyqfoN9WBd6Qju74qMZ8EcebbT5JKRYSGGVLW`

### Frontend tracking

All public and authenticated pages (`index.html`, `login.html`, `register.html`, `profile.html`, `personality.html`, `chat.html`, `admin.html`, `banned.html`) include the PostHog web snippet.

Key events captured:
- `user_signed_in` - User authenticated with email/password.
- `user_registered` - New user created an account.
- `ai_decode` - Scenario submitted to AI omen decoder (tracks scenario and premium status).
- `diary_entry_saved` - Omen added to user's personal diary.
- `tab_switched` - Navigation between categories/tabs.
- `banned_page_viewed` - User hit the ban screen.
- `admin_toggle_premium` / `admin_toggle_ban` - Admin permission audit log.

### Backend AI Telemetry

The `/api/decode` serverless endpoint reports execution metrics, token counts, and latency to PostHog using `posthog-node` and OpenTelemetry:
- Tracks `$ai_generation` events with model name, latency, prompt tokens, and completion tokens.
- Exports structured logs for successes and upstream failures.
- Optional Vercel environment variables: `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` (defaults to EU Cloud).

### Admin Panel & Live Monitoring

The admin panel (`admin.html`) provides:
- Live guest & visitor traffic insights via PostHog Web Analytics (`https://eu.posthog.com/web-analytics`).
- Real-time event streams (`https://eu.posthog.com/events`).
- Session replays to watch full visitor interactions (`https://eu.posthog.com/replay`).
- Instant deep-links to specific user profiles and activity timelines in PostHog (`https://eu.posthog.com/person/{uid}`).

## Search Console reports

The optional `search_console_report.py` script reads Search Console performance data for the verified OmenLog property.

1. In Google Cloud Console, enable the **Google Search Console API**.
2. Create an OAuth client ID for a **Desktop app**.
3. Download its JSON file into this project as `search-console-oauth-client.json`. This file is ignored by Git.
4. Install the reporting dependencies:

   ```powershell
   python -m pip install -r requirements-seo.txt
   ```

5. Run the report:

   ```powershell
   python search_console_report.py
   ```

The first run opens a Google authorization page. The refresh token is saved locally in `.search-console-token.json`, which is also ignored by Git. Use `--days 90` or `--limit 100` to change the report range and number of queries.

## Notes

The Firebase web configuration is safe to include in frontend code. Security is enforced through Firebase Authentication and Firestore Security Rules, not by hiding the web configuration.
