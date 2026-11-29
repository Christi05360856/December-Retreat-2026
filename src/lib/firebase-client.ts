import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

/*
  The auth domain must be a bare domain such as "my-app.firebaseapp.com".
  This cleans common typing mistakes (quotes, "http//", slashes) so a wrong
  value in Vercel can no longer break sign-in.
*/
function cleanDomain(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^https?:?\/*/i, "")
    .replace(/\/+$/, "");
  return cleaned || undefined;
}

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: cleanDomain(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function getClientAuth() {
  const app = getApps().length > 0 ? getApp() : initializeApp(config);
  return getAuth(app);
}
