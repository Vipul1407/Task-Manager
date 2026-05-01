# TaskFlow — Team Task Manager

A full-stack collaborative task management web application where teams can create projects, assign tasks, and track progress with role-based access control.

> **Live Demo:** `task-manager-production-a0ec.up.railway.app`
> **GitHub:** `https://github.com/Vipul1407/Task-Manager`

---

## Features

- **JWT Authentication** — Secure signup/login with token-based sessions
- **Project Management** — Create projects; creator becomes Admin automatically
- **Team Management** — Admins can add/remove members by email; assign roles
- **Task Management** — Create tasks with title, description, due date, priority, status, and assignment
- **Role-Based Access Control:**
  - **Admin:** Full CRUD on tasks, projects, and members
  - **Member:** Can only view assigned projects and update status on their tasks
- **Dashboard** — Live stats with charts: tasks by status, tasks per user, overdue alerts
- **Overdue Detection** — Automatic flagging of past-due incomplete tasks

---

## Tech Stack

| Layer      | Technology                     |
| ---------- | ------------------------------ |
| Frontend   | React 18 + Vite + Tailwind CSS |
| Backend    | Node.js + Express              |
| Database   | SQLite (via better-sqlite3)    |
| Auth       | JWT (jsonwebtoken + bcryptjs)  |
| Charts     | Recharts                       |
| Icons      | Lucide React                   |
| Deployment | Railway                        |

---

## Project Structure

```
taskmanager/
├── backend/
│   ├── src/
│   │   ├── db/database.js        # SQLite setup & schema
│   │   ├── middleware/auth.js    # JWT middleware + RBAC helpers
│   │   ├── routes/
│   │   │   ├── auth.js           # Signup, Login, /me
│   │   │   ├── projects.js       # Project CRUD + member management
│   │   │   ├── tasks.js          # Task CRUD with role enforcement
│   │   │   └── dashboard.js      # Aggregated stats
│   │   └── index.js              # Express app entry point
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/client.js         # Axios instance with interceptors
│   │   ├── components/           # Layout, TaskCard, UI primitives
│   │   ├── context/AuthContext   # Global auth state
│   │   └── pages/                # Login, Signup, Dashboard, Projects, etc.
│   ├── index.html
│   └── package.json
├── railway.toml
├── nixpacks.toml
└── README.md
```

---

## API Endpoints

### Authentication

| Method | Endpoint           | Description                      |
| ------ | ------------------ | -------------------------------- |
| POST   | `/api/auth/signup` | Register a new user              |
| POST   | `/api/auth/login`  | Login and receive JWT            |
| GET    | `/api/auth/me`     | Get current user (auth required) |

### Projects

| Method | Endpoint                            | Access                       |
| ------ | ----------------------------------- | ---------------------------- |
| GET    | `/api/projects`                     | All projects user belongs to |
| POST   | `/api/projects`                     | Create project (auto-admin)  |
| GET    | `/api/projects/:id`                 | Project detail + members     |
| PUT    | `/api/projects/:id`                 | Update project (admin only)  |
| DELETE | `/api/projects/:id`                 | Delete project (admin only)  |
| POST   | `/api/projects/:id/members`         | Add member by email (admin)  |
| PUT    | `/api/projects/:id/members/:userId` | Update member role (admin)   |
| DELETE | `/api/projects/:id/members/:userId` | Remove member (admin)        |

### Tasks

| Method | Endpoint                         | Access                                                           |
| ------ | -------------------------------- | ---------------------------------------------------------------- |
| GET    | `/api/projects/:projectId/tasks` | List tasks (supports filters)                                    |
| POST   | `/api/projects/:projectId/tasks` | Create task (admin only)                                         |
| GET    | `/api/tasks/:id`                 | Task detail                                                      |
| PUT    | `/api/tasks/:id`                 | Update task (admin: all fields; member: status only if assigned) |
| DELETE | `/api/tasks/:id`                 | Delete task (admin only)                                         |

### Dashboard

| Method | Endpoint         | Description                         |
| ------ | ---------------- | ----------------------------------- |
| GET    | `/api/dashboard` | Aggregated stats for logged-in user |

---

## Local Development

### Prerequisites

- Node.js 18+
- npm 9+

### Setup

```bash
# 1. Clone the repository
git clone https://github.com/Vipul1407/Task-Manager
cd taskmanager

# 2. Install dependencies
npm install --prefix backend
npm install --prefix frontend

# 3. Configure backend environment
cp backend/.env.example backend/.env
# Edit backend/.env — set JWT_SECRET to something secure

# 4. Start backend (runs on :5000)
npm run dev:backend

# 5. In a new terminal, start frontend (runs on :5173)
npm run dev:frontend

# Open http://localhost:5173
```

### Environment Variables

**backend/.env**

```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your-very-secret-key-here
DB_DIR=./data
ALLOWED_ORIGINS=http://localhost:5173
```

---

## Deployment on Railway

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/Vipul1407/Task-Manager.git
git push -u origin main
```

### Step 2: Deploy on Railway

1. Go to [railway.app](https://railway.app) and sign in
2. Click **New Project** → **Deploy from GitHub repo**
3. Select your repository
4. Railway auto-detects the `nixpacks.toml` and builds the app

### Step 3: Set Environment Variables

In Railway dashboard → your service → **Variables** tab, add:

| Variable     | Value                                    |
| ------------ | ---------------------------------------- |
| `NODE_ENV`   | `production`                             |
| `JWT_SECRET` | _(generate a long random string)_        |
| `DB_DIR`     | `/app/data`                              |
| `PORT`       | `8080` (Railway sets this automatically) |

### Step 4: Add a Volume (for persistent database)

1. In Railway → your service → **Volumes**
2. Add volume mounted at `/app/data`
3. This persists your SQLite database across deploys

### Step 5: Get your URL

Railway auto-assigns a public URL like `https://taskmanager-production.up.railway.app`.

---

## Database Schema

```sql
users          (id, name, email, password_hash, created_at)
projects       (id, name, description, created_by, created_at)
project_members(id, project_id, user_id, role, joined_at)
tasks          (id, project_id, title, description, due_date,
                priority, status, assigned_to, created_by,
                created_at, updated_at)
```

**Relationships:**

- `projects.created_by` → `users.id`
- `project_members` is a join table between `projects` and `users` with a `role` field (`admin`/`member`)
- `tasks.assigned_to` → `users.id` (nullable)
- `tasks.project_id` → `projects.id` (cascade delete)

---

## Role-Based Access Control

| Action                   | Admin | Member             |
| ------------------------ | ----- | ------------------ |
| View project             | ✅    | ✅                 |
| Create/edit/delete tasks | ✅    | ❌                 |
| Update task status       | ✅    | ✅ (assigned only) |
| Add/remove members       | ✅    | ❌                 |
| Delete project           | ✅    | ❌                 |
| View dashboard           | ✅    | ✅                 |

---

## License

MIT
