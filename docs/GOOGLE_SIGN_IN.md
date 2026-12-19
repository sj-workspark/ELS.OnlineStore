# Google Sign-In Setup

Google sign-in uses Google Identity Services in the frontend and verifies the returned ID token on the backend. The first verified Google sign-in creates a buyer account; subsequent sign-ins use the same Google identity. If a password account already uses that verified email, the Google identity is linked to it.

1. In Google Cloud Console, create an OAuth 2.0 Client ID of type **Web application**.
2. Add the exact frontend origin(s) to **Authorized JavaScript origins** (for example, `http://localhost:5500` when using VS Code Live Server; use the actual origin and port serving the page).
3. Set `GOOGLE_CLIENT_ID` in the project-root `.env` file to the Web Client ID ending in `apps.googleusercontent.com`. The backend loads this file.
4. Restart the backend. The frontend fetches the public Client ID from `/api/auth/google/config`; no client secret is needed or should be added.

The Google button appears only after this configuration is available. The backend verifies the token audience and requires a verified Google email before creating or linking an account.
