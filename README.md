# OmenLog

OmenLog is a web app for exploring folklore, superstitions, and everyday omens. Users can search omen scenarios, combine multiple events, decode custom scenarios, and keep a personal omen diary.

## Features

- Explore omen meanings and cultural folklore.
- Search and filter omen scenarios.
- Interpret combinations of multiple omens.
- Create an account with Firebase Authentication.
- Sign in and out with persistent sessions.
- Save, view, and delete personal diary entries.
- Store diary data securely in Cloud Firestore.
- Light and dark themes.
- Responsive desktop and mobile layout.

## Project files

- `index.html` - Main OmenLog application.
- `login.html` - Firebase email/password sign-in page.
- `register.html` - Firebase account registration page.
- `profile.html` - Authenticated profile and account settings page.
- `api/decode.js` - Secure Vercel serverless endpoint for Gemini AI decoding.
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
