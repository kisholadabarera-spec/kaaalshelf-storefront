# Kaaalshelf

Kaaalshelf is a React storefront and Express admin application for a retail shelving business. It includes a JSON-backed demo database and sample records.

## Run locally

**Prerequisites:** Node.js 22 or newer.

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set any required secrets.
3. Start the development server: `npm run dev`

Build for production with `npm run build`, then start with `npm start`.

## Railway deployment

Deploy this repository as a Node.js service. Use `npm run build` as the build command and `npm start` as the start command. Set `ADMIN_EMAIL` and a strong `SESSION_SECRET` in the service variables. Leave `ADMIN_PASSCODE` unset for first-time owner setup at `/admin`; create the admin account immediately because the first setup claim is one-time. After an account is created, its stored password is used for sign-in and password changes. Add any optional integration secrets there as well; do not commit them.

The storefront is served at `/`, and the separate admin sign-in/dashboard is at `/admin`. The app stores its database at `data/db.json`. Attach a persistent Railway volume at `/app/data` so application data survives redeploys and restarts. Generate a public domain in Railway after deployment.
