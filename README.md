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
- Parameterized SQL queries to prevent SQL injection

## Tech Stack

Node.js, Express.js, MySQL, bcryptjs, jsonwebtoken, dotenv, Git

## Project Structure

```
backend/
├── database/schema.sql
├── src/
│   ├── config/db.js
│   ├── controllers/
│   ├── middleware/authMiddleware.js
│   ├── routes/
│   ├── app.js
│   └── server.js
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
2. Create a MySQL database named `snippet_share` and run `database/schema.sql`.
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
| GET | /api/share/:shareId | No | View a public snippet by share link |

Protected routes need the header `Authorization: Bearer <token>`.

### Example

Signup request body:
```json
{ "name": "Test User", "email": "test@example.com", "password": "secret123" }
```

Create snippet request body:
```json
{ "title": "Hello", "content": "print(1)", "language": "python", "is_public": true }
```

## Security Notes

- Passwords are hashed with bcrypt (10 rounds) and never returned by the API.
- Every snippet query filters by the user id from the verified token, so users cannot access each other's private data.
- Secrets live in `.env`, which is excluded from version control.
- Login returns the same message for a wrong email or a wrong password.

## Planned Improvements

- Rate limiting and snippet expiry
- Automated tests and CI with GitHub Actions
- React frontend
- Docker and live deployment