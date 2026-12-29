# Snippet Share

![CI](https://github.com/NaredlaRasaliReddy3/snippet-share/actions/workflows/ci.yml/badge.svg)

A REST API backend for saving and sharing code snippets. Users register, log in with JWT authentication, manage their own snippets, and share public snippets through a link.

## Features

- User signup with validation and duplicate-email check
- Passwords stored only as bcrypt hashes
- Login that returns a JWT token
- Protected routes using authentication middleware
- Create, view, update, and delete snippets (owner only)
- Public share links that work without login
- Snippet expiry (expired snippets disappear from share links)
- Version history with restore, using SQL transactions
- Parameterized SQL queries to prevent SQL injection
- Helmet security headers and rate limiting
- Automated tests with continuous integration

## Tech Stack

Node.js, Express.js, MySQL, bcryptjs, jsonwebtoken, Helmet, express-rate-limit, Jest, Supertest, GitHub Actions

## Project Structure

```
.github/workflows/ci.yml
backend/
├── database/schema.sql
├── src/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
└── package.json
```

## Setup

1. Clone the repository and install packages:
   ```
   git clone https://github.com/NaredlaRasaliReddy3/snippet-share.git
   cd snippet-share/backend
   npm install
   ```
2. Create a MySQL database named `snippet_share` and run `database/schema.sql` on it.
3. Copy `.env.example` to `.env` and fill in your MySQL password and a JWT secret.
4. Start the server:
   ```
   npm run dev
   ```
   The API runs at `http://localhost:5000`.

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | /api/health | No | Server and database check |
| POST | /api/auth/signup | No | Register a new user |
| POST | /api/auth/login | No | Log in and receive a JWT |
| GET | /api/auth/me | Yes | Get the logged-in user's profile |
| POST | /api/snippets | Yes | Create a snippet |
| GET | /api/snippets | Yes | List my snippets |
| GET | /api/snippets/:id | Yes | View one of my snippets |
| PUT | /api/snippets/:id | Yes | Update my snippet |
| DELETE | /api/snippets/:id | Yes | Delete my snippet |
| GET | /api/snippets/:id/versions | Yes | List version history |
| GET | /api/snippets/:id/versions/:versionNumber | Yes | View one version |
| POST | /api/snippets/:id/versions/:versionNumber/restore | Yes | Restore a version |
| GET | /api/share/:shareId | No | View a public snippet by share link |

Protected routes need the header `Authorization: Bearer <token>`.

### Example

Signup request body:
```json
{ "name": "Test User", "email": "test@example.com", "password": "secret123" }
```

Create snippet request body (`expires_in_hours` is optional):
```json
{ "title": "Hello", "content": "print(1)", "language": "python", "is_public": true, "expires_in_hours": 24 }
```

## Testing

Tests use Jest and Supertest against a separate `snippet_share_test` database.

```
cd backend
npm test
```

28 tests cover authentication, validation, ownership checks, version history, expiry, and public sharing. Tests run automatically on every push with GitHub Actions.

## Security Notes

- Passwords are hashed with bcrypt (10 rounds) and never returned by the API.
- Every snippet query filters by the user id from the verified token, so users cannot access each other's private data.
- Secrets live in `.env`, which is excluded from version control.
- Login returns the same message for a wrong email or a wrong password.
- Login and signup are limited to 20 attempts per 15 minutes per IP address.
- Helmet adds standard security headers to every response.

## Planned Improvements

- React frontend
- Docker and live deployment