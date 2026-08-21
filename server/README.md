# QuantumGen Inc — Website

## What's inside
- `index.html`, `about.html`, `services.html`, `careers.html`, `contact.html` — the website
- `css/style.css`, `js/main.js`, `assets/logo.jpg` — shared styles, scripts, logo
- `server/` — optional Node.js backend (Express + SQLite) that stores contact form messages

## Option 1: Static only (easiest)
Just open `index.html` in a browser, or host the folder for free on Netlify / Vercel /
GitHub Pages. The contact form will show a notice instead of sending (no backend).
Tip: you can also point the form at a service like Formspree if you want email
notifications without running a server.

## Option 2: With backend + database
Requires Node.js 18+ (https://nodejs.org).

    cd server
    npm install
    npm start

Then open http://localhost:3000 — the same site is served, and the contact form now
saves messages into `server/data/quantumgen.db` (SQLite).

View submissions at:
    http://localhost:3000/api/messages?key=change-me-please

**Important:** set your own admin key before deploying:
    ADMIN_KEY=your-secret-key npm start

## Deploying with the backend
Render.com or Railway.app can host this for free/cheap:
1. Push the whole folder to a GitHub repository.
2. Create a new "Web Service", set root to `server`, build `npm install`, start `npm start`.
3. Add an environment variable `ADMIN_KEY` with your own secret.

## Custom domain
Point quntumgeninc.com at your host (Netlify/Vercel/Render all provide DNS
instructions) and enable the free SSL certificate they offer.
