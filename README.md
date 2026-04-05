# Finance Dashboard Backend

Backend API for finance dashboard with role-based access control.

## Quick Start

```bash
npm install
copy .env.example .env
npm run dev
```

Server runs on `http://localhost:4000`

## Test Users

| Username | Password | Role |
|----------|----------|------|
| admin | Admin@123 | admin |
| analyst | Analyst@123 | analyst |
| viewer | Viewer@123 | viewer |

## Tech Used

- Node.js + Express
- MongoDB with Mongoose
- JWT for auth
- Zod for validation
- Swagger (OpenAPI) for API docs
- Jest for testing

## Folder Structure

```
src/
├── config/         # db and env config
├── middleware/     # auth, validation, rate limiting
├── models/         # User, FinancialRecord schemas
├── routes/         # API endpoints
├── utils/          # helpers (auth, cache, logger)
└── tests/          # integration tests
```

## API Endpoints

### Auth
- `POST /auth/login` - get JWT token
- `GET /auth/me` - current user info

### Users (admin only)
- `GET /users` - list users
- `POST /users` - create user
- `GET /users/:id` - get user
- `PATCH /users/:id` - update user
- `DELETE /users/:id` - delete user

### Records
- `GET /records` - list records (admin/analyst)
- `POST /records` - create record (admin)
- `GET /records/:id` - get record (admin/analyst)
- `PUT /records/:id` - update record (admin)
- `DELETE /records/:id` - delete record (admin)

Query params for listing: `type`, `category`, `startDate`, `endDate`, `skip`, `limit`

### Dashboard
- `GET /dashboard/summary` - financial summary (all roles)
- `GET /health` - server health check

### API Docs
- `GET /api-docs` - interactive Swagger UI
- `GET /api-docs.json` - OpenAPI JSON spec

## Roles & Permissions

- **Admin** - full access to everything
- **Analyst** - can read records and dashboard
- **Viewer** - dashboard only

## Example Requests

Login:
```bash
curl -X POST http://localhost:4000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'
```

Create record (need token):
```bash
curl -X POST http://localhost:4000/records \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":1000,"type":"income","category":"Salary","date":"2026-04-01"}'
```

## Running Tests

```bash
npm test
```

Uses in-memory MongoDB so no setup needed.

## Notes

- Passwords hashed with bcrypt
- Dashboard results are cached for 5 mins
- Rate limiting: 10 req/min for auth, 100 req/min for API
- Added indexes on date, category, type for faster queries

## What I'd Add With More Time

- Redis for distributed caching
- Refresh tokens
- Audit logs
- Export to CSV/PDF
- More test coverage
