# Sornelo

Sornelo is a habit-building app where players track personal habits, work on shared guild habits, and follow their progress through XP, skills, and achievements.

## Requirements

- Node.js 24 or newer
- MySQL 8.4

## Run locally

1. Create a MySQL database and copy `Backend/.env.example` to `Backend/.env`. Fill in the database settings and, if you want account emails to send, the SMTP settings. Keep real credentials in `.env` files or your secret manager.
2. Install and migrate the backend:

   ```sh
   cd Backend
   npm ci
   npm run db:migrate
   npm run dev
   ```

3. In a second terminal, install and start the frontend:

   ```sh
   cd Frontend
   npm ci
   npm run dev
   ```

The Vite development server proxies `/api` requests to `http://localhost:3000` by default. Set `VITE_API_PROXY_TARGET` in `Frontend/.env` if the backend runs elsewhere. More backend setup and API details are in [Backend/README.md](Backend/README.md).

## Build with Docker

From the repository root:

```sh
docker build -t sornelo:release .
```

Supply production settings at runtime through a protected environment file or your hosting provider's secret settings. Do not add real credentials to the repository or Docker image.

## Configuration templates

- `Backend/.env.example` lists local backend settings.
- `Backend/.env.production.example` lists production backend settings.
- `Frontend/.env.example` lists the local frontend proxy setting.

These files are templates only. Store real values outside source control.
