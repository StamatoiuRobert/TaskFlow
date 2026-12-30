# TaskFlow

A task manager: projects with a three-column board (To do, In progress, Done), tags, priorities, due dates and comments.

## Features

- **Projects** in a sidebar, each with its own board. Create, rename, edit and delete projects; task counts per project.
- **Tasks** with a name, description, status, priority, due date and tags. Create and edit them in a pop-up, rename them in place, or use the right-click menu.
- **Drag and drop**: drag a card to another column to change its status, or onto a project in the sidebar to move it there. Drag a column by its header to reorder the columns (or sort them by task count, most or fewest first); the order is remembered.
- **Search** the names and descriptions of tasks in all projects, or only the open one; press `/` to jump to the search box.
- **Tags** shared by everyone, each with its own colour. Create, rename and delete them, and filter the board (and search results) by several tags at once, matching any or all of them.
- **Due dates**: cards show how long is left, turning yellow under a day and red under an hour. An hour before the deadline you get a reminder in the app and, if you allow it, a system notification.
- **Done tasks timeout**: optionally, done tasks move to a hidden **Completed** column after a time you choose; "Show completed" brings it up, and dragging a task out revives it.
- **Friends and chat**: send a friend request by email; once accepted, chat one to one. The sidebar lists your friends with their picture, the last message and an unread count, and messages, "Seen" and "typing…" show up live.
- **Profile page**: change your name, profile picture and password, and set your preferences.
- **Themes**: Mint, Ocean, Amber, Christmas, Gold and High contrast, each in a light and a dark version, plus a System mode that follows your device. Pick one from a carousel on the profile page; the colours fade over half a second, and your choice is saved to your account. You can also import theme files from other people, and export any theme to share it or as a starting point for your own.
- Works on phones, tablets and desktops.

## Tech stack

| Part | Built with |
|---|---|
| Backend (`backend/Api`) | ASP.NET Core (.NET 11), Entity Framework Core, PostgreSQL (Npgsql), JWT authentication, BCrypt |
| Frontend (`web`) | React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui (React Aria components), React Router |

## Project structure

```
TaskFlow/
├── backend/
│   ├── Api/
│   │   ├── Controllers/     API endpoints (auth, user, projects, tasks with their comments, tags, friends, chat)
│   │   ├── Data/            DbContext, entity configurations, EF Core migrations
│   │   ├── DTOs/            Request and response records, plus mappings
│   │   ├── Hubs/            SignalR hub for live chat
│   │   ├── Models/          Entities
│   │   ├── Services/        JWT tokens, expired-task cleanup
│   │   ├── Api.http         Example requests
│   │   └── Dockerfile       API image, plus the migrations image
│   └── Taskflow.slnx
├── web/
│   ├── Dockerfile           Builds the frontend and serves it with nginx (nginx.conf)
│   └── src/
│       ├── api/             Calls to the backend
│       ├── components/      UI, layout, tasks, projects, profile, chat
│       ├── hooks/           Shared state (projects, layout, reminders)
│       ├── lib/             Helpers (auth, theme, dates, drag and drop)
│       ├── pages/           Routes: sign in, sign up, home, project board, profile
│       ├── themes/          Colour themes, one JSON file each
│       └── types/           TypeScript types matching the API
├── docs/                    Project description
└── docker-compose.yml       Everything in containers (settings in .env, see .env.example)
```

## Getting started

### Requirements

- [.NET 11 SDK](https://dotnet.microsoft.com/download)
- [Node.js](https://nodejs.org/) 20 or later
- [PostgreSQL](https://www.postgresql.org/) 15 or later

### 1. Database

Create a PostgreSQL database and a user that owns it. The development defaults are a database and a user both called `taskflow`, on `localhost`.

### 2. Backend

Set the connection string and a JWT signing key in `backend/Api/appsettings.Development.json`, or keep them out of the repository with user secrets:

```bash
cd backend/Api
dotnet user-secrets set "ConnectionStrings:Default" "Host=localhost;Database=taskflow;Username=taskflow;Password=<your password>"
dotnet user-secrets set "Jwt:Key" "<a long random string, at least 32 characters>"
```

Then create the tables and start the API:

```bash
cd backend
dotnet tool restore            # installs dotnet-ef
cd Api
dotnet ef database update      # applies the migrations
dotnet run
```

The API runs at `http://localhost:5017`, with Swagger UI at `http://localhost:5017/swagger` (development only).

### 3. Frontend

```bash
cd web
cp .env.example .env           # then set VITE_API_URL=http://localhost:5017/api
npm install
npm run dev
```

Open `http://localhost:5173` and create an account on the sign-up page.

If the frontend runs on another address, add it to `Cors:AllowedOrigins` in `backend/Api/appsettings.json`.

## Running with Docker

The whole app (database, API and frontend) can also run in containers. You need [Docker](https://www.docker.com/) with Docker Compose; .NET, Node and PostgreSQL don't have to be installed.

```bash
cp .env.example .env           # then set POSTGRES_PASSWORD and JWT_KEY
docker compose up --build
```

Open `http://localhost:8080` and create an account. To use another port, set `WEB_PORT` in `.env`.

| Container | What it does |
|---|---|
| `db` | PostgreSQL. Its data is kept in the `pgdata` volume, so it survives restarts. |
| `migrate` | Applies the database migrations, then exits. It runs on every `up`, before the API starts. |
| `api` | The API, reachable only through `web`. |
| `web` | nginx: serves the built frontend and forwards `/api` to the API. The app and the API share one address, so no CORS setup is needed. |

- `docker compose down` stops everything and keeps the data; `docker compose down -v` deletes the data too.
- The containers' database is separate from your development database, and isn't published to your machine, so it can't clash with a local PostgreSQL. To reach it, uncomment `ports` under `db` in `docker-compose.yml` (port 5433).
- After pulling changes, run `docker compose up --build` again to rebuild the images. New migrations are applied on the way up.
- For day-to-day coding, `npm run dev` and `dotnet run` (above) are quicker, because they reload as you edit.

## Deploying for free

Three free services, one per part: [Neon](https://neon.tech) for the database, [Render](https://render.com) for the API (from `backend/Api/Dockerfile`), and [Vercel](https://vercel.com) for the frontend. Vercel can't run the API itself: it has no .NET runtime and doesn't keep the chat's WebSocket open.

1. **Database (Neon).** Create a project, then copy the connection string in its .NET format:
   `Host=…;Database=…;Username=…;Password=…;SSL Mode=Require`.
2. **Tables.** From your machine, apply the migrations to that database:
   ```bash
   cd backend/Api
   dotnet ef database update --connection "<the Neon connection string>"
   ```
   Run this again whenever a new migration is added.
3. **API (Render).** New → Web Service → your GitHub repo, with:
   - Language: Docker. Dockerfile path: `backend/Api/Dockerfile`. Docker build context: `backend`.
   - Instance type: Free.
   - Environment variables:
     - `ConnectionStrings__Default`: the Neon connection string
     - `Jwt__Key`: a long random string (for example `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`)
     - `PORT`: `8080` (the port the API listens on in its container)
     - `Cors__AllowedOrigins__0`: your Vercel address, once you have it (step 5)

   Your API is then at `https://<name>.onrender.com`.
4. **Frontend (Vercel).** Add New → Project → your GitHub repo, with:
   - Root directory: `web`. Framework preset: Vite.
   - Environment variable `VITE_API_URL`: `https://<name>.onrender.com/api`
5. **Connect them.** Copy the address Vercel gives you (`https://<project>.vercel.app`) into `Cors__AllowedOrigins__0` on Render, and save; Render restarts the API.

Every push to `main` then deploys both again. `web/vercel.json` sends every path to `index.html`, so reloading a page like `/projects/3` works.

Limits of the free tiers:
- Render's free API goes to sleep after about 15 minutes without requests, and the first request after that takes up to a minute while it wakes up. Chat connections drop while it sleeps and reconnect afterwards.
- Neon's free database is small (a fraction of a GB), which is plenty for this app.
- `VITE_API_URL` is built into the frontend, so after changing it, redeploy on Vercel.
- Vercel's preview deployments (one per branch) get their own addresses, which the API's CORS setting doesn't allow; use the production address.

## Scripts

| Where | Command | What it does |
|---|---|---|
| `web` | `npm run dev` | Development server with hot reload |
| `web` | `npm run build` | Type-check and build for production into `web/dist` |
| `web` | `npm run lint` | ESLint |
| `web` | `npm run preview` | Serve the production build locally |
| `backend/Api` | `dotnet run` | Start the API |
| `backend/Api` | `dotnet ef migrations add <Name>` | Create a migration after changing the models |
| `backend/Api` | `dotnet ef database update` | Apply pending migrations |

## Adding a theme

Each theme is a JSON file in `web/src/themes` with a light and a dark palette:

```json
{
  "id": "ocean",
  "name": "Ocean",
  "description": "Deep sea blues and sea-foam cyan.",
  "light": { "background": "oklch(0.985 0.01 230)", "foreground": "oklch(0.26 0.06 260)", "...": "..." },
  "dark":  { "background": "oklch(0.17 0.035 250)", "foreground": "oklch(0.95 0.015 230)", "...": "..." }
}
```

1. Copy an existing file, such as `mint.json`, and change the `id` (lowercase letters, digits and dashes), the `name`, the `description` and the colours. Values can be any CSS colour.
2. Add the file to `THEMES` in `web/src/themes/index.ts`, in the position you want it in the carousel.

Each palette needs every colour key that `mint.json` has. These are the CSS variables in `web/src/index.css`, without the `--`. If a key is missing, `npm run build` stops with a type error. Status, priority and tag colours stay the same in every theme.

You don’t need to rebuild to try a theme: on the profile page, **Import theme…** loads a theme file into the carousel and saves it to your account. An imported theme can’t reuse a built-in id. Importing a file with the same id as an earlier import replaces that theme. You can have up to 20 imported themes.

## API overview

All endpoints are under `/api` and, apart from sign-up and sign-in, need a `Authorization: Bearer <token>` header.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` |
| User | `GET`, `PATCH`, `DELETE /user`; `POST /user/password`; `PUT`, `DELETE /user/avatar`; `PUT /user/preferences`; `GET`, `PUT /user/themes` (imported themes) |
| Projects | `GET`, `POST /projects`; `GET`, `PUT`, `DELETE /projects/{id}`; `GET /projects/{id}/tasks` (`?includeCompleted=true` for timed-out tasks too) |
| Tasks | `GET /tasks?q=…&projectId=…` (search); `POST /tasks`; `GET`, `PUT`, `DELETE /tasks/{id}`; `PATCH /tasks/{id}/status`; `PATCH /tasks/{id}/project`; `GET /tasks/{id}/tags`; `POST`, `DELETE /tasks/{id}/tags/{tagId}`; `GET`, `POST /tasks/{id}/comments` |
| Tags | `GET`, `POST /tags`; `PATCH`, `DELETE /tags/{id}` |
| Friends | `GET /friends` (friends and requests); `POST /friends/requests` (by email); `POST /friends/requests/{id}/accept`; `DELETE /friends/requests/{id}` (decline or cancel); `DELETE /friends/{userId}` |
| Chat | `GET /chats/{userId}/messages?before=…`; `POST /chats/{userId}/messages`; `POST /chats/{userId}/read`. Live events (new messages, "Seen", "typing…", friend changes) come through the SignalR hub at `/api/hubs/chat`, which takes the token as `?access_token=`. |

See `backend/Api/Api.http` for example requests, or Swagger UI for the full list.
