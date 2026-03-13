# Copier Meter Reading Capture System

A web-based system for capturing monthly copier meter readings, used for contract billing purposes.

## Features

- **Monthly Meter Reading Capture**: Enter readings for mono, colour, and scan meters
- **Validation**: Prevents meter rollback (current reading < previous)
- **Over-Volume Alerts**: Flags machines exceeding monthly volume limits
- **Role-Based Access**: Admin and user roles with appropriate permissions
- **Excel Export**: Export monthly readings to spreadsheet format
- **Machine Configuration**: Admin interface to configure machines and enabled meters

## Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS, React Query
- **Backend**: Node.js, Express, Prisma ORM
- **Database**: PostgreSQL
- **Authentication**: JWT with bcrypt password hashing

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## Getting Started

### 1. Clone and Install Dependencies

```bash
cd copier-meter-system

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE copier_meter_db;
```

Update the `.env` file in the backend folder with your database credentials:

```env
DATABASE_URL="postgresql://username:password@localhost:5432/copier_meter_db?schema=public"
JWT_SECRET="your-secure-secret-key"
```

### 3. Run Database Migrations

```bash
cd backend
npx prisma migrate dev --name init
```

### 4. Seed Sample Data

```bash
npm run db:seed
```

This creates:
- Admin user: `admin@example.com` / `admin123`
- Regular user: `user@example.com` / `user123`
- 10 sample copier machines with various configurations
- Last month's readings for testing

### 5. Start the Application

In two separate terminals:

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

## Docker deployment

The project includes a root-level `docker-compose.yml` that runs PostgreSQL, the backend API, and the frontend (nginx-serving static build). Use this for local containerised runs or for deploying to a platform like Coolify.

### Prerequisites

- Docker and Docker Compose
- For production: set required env vars (see below)

### Quick start with Docker Compose

1. Copy env example and set required values:

```bash
cp env.example .env
# Edit .env: set DB_PASSWORD and JWT_SECRET (and FRONTEND_URL for production)
```

2. Build and start:

```bash
docker compose up -d --build
```

3. Access:

- Frontend: http://localhost (port 80)
- Backend API: http://localhost:3001

4. (Optional) Seed the database:

```bash
docker compose exec backend npm run db:seed
```

### Deploying to Coolify

Coolify can deploy this repo using the root `docker-compose.yml`.

1. In Coolify, create a new resource and choose **Docker Compose** (or **Docker** with Compose).
2. Point it at this repository and use the root directory (where `docker-compose.yml` lives).
3. Set environment variables in Coolify (or use a `.env` in the repo; avoid committing secrets). Required:
   - `DB_USER`, `DB_PASSWORD`, `DB_NAME` (or use defaults)
   - `JWT_SECRET` (use a strong random value in production)
   - `FRONTEND_URL`: public URL of the frontend (e.g. `https://copiermeter.yourdomain.com`) so the backend can allow CORS and callbacks.

4. **Routing** (choose one):

   - **Same domain**: If Coolify’s proxy serves frontend and backend on one domain (e.g. `/` to frontend, `/api` to backend), leave `VITE_API_URL` unset. The frontend will use relative `/api/v1`. Configure the proxy so `/api` goes to the `backend` service (port 3001) and `/` to the `frontend` service (port 80).
   - **Different domains**: If the API is on a different domain (e.g. `https://api.yourdomain.com`), set `VITE_API_URL=https://api.yourdomain.com` (no trailing slash). The frontend build will then call that API base URL.

5. Expose the **frontend** (and optionally the **backend** if you use a separate API domain) in Coolify and attach your domain(s). Ensure `FRONTEND_URL` matches the frontend domain you use.

6. After first deploy, seed the database if needed:

```bash
# Via Coolify shell or your own SSH to the host
docker compose exec backend npm run db:seed
```

The existing `backend/docker-compose.yml` (backend + postgres only) remains for backend-only development; use the root `docker-compose.yml` for full-stack and Coolify deployment.

## Usage

### For Users

1. Log in with your credentials
2. Navigate to **Monthly Capture** to enter meter readings
3. Only applicable meter types are shown per machine
4. Save readings - validation prevents lower values than previous month
5. View history and export to Excel from the **History** page

### For Administrators

Additional features available:
- **Machines**: Add, edit, configure machines and their enabled meters
- **Users**: Manage system users and roles

## API Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/auth/login` | POST | No | User login |
| `/api/auth/me` | GET | Yes | Get current user |
| `/api/machines` | GET | Yes | List machines |
| `/api/machines` | POST | Admin | Create machine |
| `/api/machines/:id` | PUT | Admin | Update machine |
| `/api/readings` | GET | Yes | Get readings by month |
| `/api/readings` | POST | Yes | Submit readings |
| `/api/readings/export` | GET | Yes | Export to Excel |
| `/api/users` | GET | Admin | List users |
| `/api/users` | POST | Admin | Create user |

## Project Structure

```
copier-meter-system/
├── docker-compose.yml   # Full-stack deploy (postgres, backend, frontend)
├── env.example          # Env vars for Docker / Coolify
├── backend/
│   ├── Dockerfile
│   ├── docker-compose.yml   # Backend + postgres only (dev)
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   └── seed.js          # Sample data
│   └── src/
│       ├── config/          # Configuration
│       ├── controllers/     # Route handlers
│       ├── middleware/      # Auth, validation
│       ├── routes/          # API routes
│       ├── schemas/         # Zod validation
│       ├── services/        # Business logic
│       └── app.js           # Express app
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/
│       ├── components/      # Reusable components
│       ├── context/         # React context
│       ├── pages/           # Page components
│       ├── services/        # API client
│       └── App.jsx          # Main app
└── README.md
```

## Validation Rules

1. **Meter Rollback Prevention**: Current reading must be >= previous month's reading
2. **Meter Type Enforcement**: Only enabled meter types accept input per machine
3. **Over-Volume Detection**: Flags when monthly usage exceeds configured maximum

## License

MIT
