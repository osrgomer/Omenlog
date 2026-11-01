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

## Notes

The Firebase web configuration is safe to include in frontend code. Security is enforced through Firebase Authentication and Firestore Security Rules, not by hiding the web configuration.
