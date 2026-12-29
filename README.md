# TaskFlow

A task manager: projects with a three-column board (To do, In progress, Done), tags, priorities, due dates and comments.

## Features

- **Projects** in a sidebar, each with its own board. Create, rename, edit and delete projects; task counts per project.
- **Tasks** with a name, description, status, priority, due date and tags. Create and edit them in a pop-up, rename them in place, or use the right-click menu.
- **Drag and drop**: drag a card to another column to change its status, or onto a project in the sidebar to move it there.
- **Search** the names and descriptions of tasks in all projects, or only the open one; press `/` to jump to the search box.
- **Tags** shared by everyone, each with its own colour. Create, rename and delete them, and filter the board (and search results) by several tags at once, matching any or all of them.
- **Due dates**: cards show how long is left, turning yellow under a day and red under an hour. An hour before the deadline you get a reminder in the app and, if you allow it, a system notification.
- **Done tasks timeout**: optionally, done tasks move to a hidden **Completed** column after a time you choose; "Show completed" brings it up, and dragging a task out revives it.
- **Profile page**: change your name, profile picture and password, and set your preferences.
- **Light and dark themes.**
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
│   │   ├── Controllers/     API endpoints (auth, user, projects, tasks with their comments, tags)
│   │   ├── Data/            DbContext, entity configurations, EF Core migrations
│   │   ├── DTOs/            Request and response records, plus mappings
│   │   ├── Models/          Entities
│   │   ├── Services/        JWT tokens, expired-task cleanup
│   │   └── Api.http         Example requests
│   └── Taskflow.slnx
├── web/
│   └── src/
│       ├── api/             Calls to the backend
│       ├── components/      UI, layout, tasks, projects, profile
│       ├── hooks/           Shared state (projects, layout, reminders)
│       ├── lib/             Helpers (auth, theme, dates, drag and drop)
│       ├── pages/           Routes: sign in, sign up, home, project board, profile
│       └── types/           TypeScript types matching the API
└── docs/                    Project description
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

## API overview

All endpoints are under `/api` and, apart from sign-up and sign-in, need a `Authorization: Bearer <token>` header.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` |
| User | `GET`, `PATCH`, `DELETE /user`; `POST /user/password`; `PUT`, `DELETE /user/avatar`; `PUT /user/preferences` |
| Projects | `GET`, `POST /projects`; `GET`, `PUT`, `DELETE /projects/{id}`; `GET /projects/{id}/tasks` (`?includeCompleted=true` for timed-out tasks too) |
| Tasks | `GET /tasks?q=…&projectId=…` (search); `POST /tasks`; `GET`, `PUT`, `DELETE /tasks/{id}`; `PATCH /tasks/{id}/status`; `PATCH /tasks/{id}/project`; `GET /tasks/{id}/tags`; `POST`, `DELETE /tasks/{id}/tags/{tagId}`; `GET`, `POST /tasks/{id}/comments` |
| Tags | `GET`, `POST /tags`; `PATCH`, `DELETE /tags/{id}` |

See `backend/Api/Api.http` for example requests, or Swagger UI for the full list.
