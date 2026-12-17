# CivicPulse

CivicPulse helps residents report neighborhood problems and follow repairs. Ward administrators can assign departments, update report status and review resolution statistics.

## Explore the app

- Browse the public issue map without signing in.
- As a citizen, add a photo and location, support existing reports and share a report link.
- As an administrator, filter reports, assign a department and track progress in Ward Analytics.

## Run locally

Use Node.js 22.12 or later in the 22.x series, npm and a MongoDB database.

### API

In PowerShell, run these commands from the repository root.

```powershell
cd backend
npm ci
Copy-Item .env.example .env -NoClobber
```

Fill in the local `.env` with your MongoDB URI, a random JWT secret, Brevo SMTP credentials for verification emails and Cloudinary credentials for uploads. Configure the sender in `backend/utils/sendEmail.js` to use an address verified with Brevo.

Run `npm run dev` in `backend`. The API defaults to port 5000.

### Web client

Open a second terminal at the repository root.

```powershell
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. The client defaults to `http://localhost:5000/api`. To target another API, set `VITE_API_URL` in `frontend/.env.local` before building.

### Optional demo

Use a dedicated disposable database. Running `npm run seed` in `backend` creates sample reports and resets demo accounts. The sign-in page includes public demo credentials with administrator access. Keep demo accounts separate from real users and data.

## Frontend checks

Run `npm run lint` and `npm run build` in `frontend`.
