# Daymark Task Tracker

A simple task app. Create an account, organize tasks, and track their status.

## What it includes

- Register and log in with hashed passwords and JWT authentication.
- Create, view, edit, and delete your own tasks.
- Search by title; filter by status and priority.
- Sort by due date and browse tasks with pagination.
- View a task count for each status.
- Use the app on desktop and mobile.

## Run it on your computer

You need Node.js and MongoDB. You can use MongoDB locally or MongoDB Atlas.

### 1. Start the backend

Open PowerShell at the project folder:

```powershell
cd server
npm install
Copy-Item .env.example .env
```

Open `server/.env` and set `MONGO_URI` to your MongoDB connection string.
For local MongoDB, the example value is already provided. For Atlas, use the
connection string from Atlas and keep its database username and password private.

Set `JWT_SECRET` to a new random value. Generate one locally with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Start the API:

```powershell
npm run dev
```

The API runs at `http://localhost:5000`.

### 2. Start the frontend

Open a second PowerShell window at the project folder:

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

Open the local address Vite prints, usually `http://localhost:5173`.

## Environment files

- `server/.env.example` shows the backend settings. Copy it to `server/.env` for
  local use, then fill in your own values.
- `client/.env.example` points the frontend to the local API.
- Never commit `.env` files or put database credentials or JWT secrets in source
  code. For Render, add backend settings in the service's Environment page; no
  `.env` file is needed on Render.

## API endpoints

Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check that the API is running |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and get a JWT |
| GET | `/api/auth/me` | Get the signed-in user |
| GET | `/api/tasks` | List tasks with search, filters, sorting, and pagination |
| GET | `/api/tasks/summary/status` | Get task counts by status |
| GET | `/api/tasks/:id` | Get one task |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Replace a task |
| PATCH | `/api/tasks/:id` | Update selected task fields |
| DELETE | `/api/tasks/:id` | Delete a task |

`GET /api/tasks` accepts `search`, `status`, `priority`, `sort=dueDate`,
`order=asc|desc`, `page`, and `limit`. Valid statuses are `todo`, `in-progress`,
and `done`. Valid priorities are `low`, `medium`, and `high`.

## Deploy with Render and Vercel

1. Push the project to GitHub. Make sure `.env` files are not included.
2. Create a MongoDB Atlas database and database user.
3. On Render, create a Web Service from the repository:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add `MONGO_URI` and a newly generated `JWT_SECRET` in Environment settings.
4. On Vercel, import the same repository:
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Set `VITE_API_URL` to your Render URL. The client adds `/api` if it is missing,
     so either the service URL or the URL ending in `/api` works.
5. Set `CLIENT_ORIGIN` in Render to your Vercel production origin, for example
   `https://your-project.vercel.app` (no trailing slash), then redeploy the backend.
   The server removes accidental trailing slashes. Render provides `PORT` automatically.
6. Check `https://YOUR-SERVICE.onrender.com/api/health`.

## Decisions and unfinished work

- Passwords use bcrypt; JWTs expire after seven days.
- Every task query is scoped to its owner. MongoDB indexes support owner,
  filter, and due-date queries.
- New tasks need a future due date. An existing overdue date can be kept while
  editing that task.
- An automated test suite has not been added yet.
