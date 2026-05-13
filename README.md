# Personal Movie & Series Tracker

Full-stack academic portfolio project for SWE5308 (Cloud Technologies).

A self-hosted watchlist where authenticated users can search the OMDb catalogue,
save titles to a personal list, and rate/review what they have watched.

## Stack

| Layer        | Technology                              |
|--------------|------------------------------------------|
| Frontend     | HTML, CSS, Vanilla JavaScript            |
| Backend      | Python 3.11 + Flask + SQLAlchemy + JWT   |
| Database     | MySQL 8.0                                |
| Reverse proxy| Nginx (also serves static assets)        |
| Orchestration| Docker Compose                           |

## Project layout

```
.
├── backend/         Flask API (auth, watchlist CRUD, OMDb integration)
│   ├── routes/        Blueprints split by domain
│   ├── services/      External integrations (OMDb)
│   └── db/init.sql    Database bootstrap
├── frontend/        Static SPA assets (HTML / CSS / JS)
├── nginx/           Reverse proxy + static asset server
├── docker-compose.yml
└── .env.example
```

## Running locally

1. Copy `.env.example` to `.env` and fill in the values. A free OMDb key can be
   obtained at https://www.omdbapi.com/apikey.aspx.
2. Start the stack:

   ```bash
   docker compose up --build
   ```

3. Open http://localhost:8080.

The MySQL data volume (`db_data`) persists across restarts. Run
`docker compose down -v` to wipe it.

## API surface (prefixed with `/api`)

| Method | Path                  | Auth | Description                            |
|--------|-----------------------|------|----------------------------------------|
| POST   | `/auth/register`      | no   | Create an account, returns a JWT       |
| POST   | `/auth/login`         | no   | Sign in, returns a JWT                 |
| GET    | `/movies`             | yes  | List the caller's watchlist            |
| POST   | `/movies`             | yes  | Add a title (by OMDb result payload)   |
| PUT    | `/movies/<id>`        | yes  | Update rating, review, watched flag    |
| DELETE | `/movies/<id>`        | yes  | Remove a title                         |
| GET    | `/movies/search?q=`   | yes  | Server-side search against OMDb        |
| GET    | `/health`             | no   | Liveness probe                         |

JWTs are passed as `Authorization: Bearer <token>` on protected endpoints.

## Admin role

Users have an `is_admin` flag (defaults to `False`). Admin users see an extra
"Admin" entry in the navbar that opens `/admin.html`, where they can list every
account, reset another user's password, or delete an account (with cascade on
that user's movies and notes).

Admin endpoints (prefixed with `/api/admin`, JWT + admin required):

| Method | Path                       | Description                |
|--------|----------------------------|----------------------------|
| GET    | `/users`                   | List every user            |
| PATCH  | `/users/<id>/password`     | Reset a user's password    |
| DELETE | `/users/<id>`              | Delete a user (cascade)    |

### Promoting a user to admin

For a fresh database the `is_admin` column is created automatically by
`db.create_all()`. To grant a user admin rights, open phpMyAdmin at
`http://localhost:8081` and run:

```sql
UPDATE movietracker.users SET is_admin = TRUE WHERE username = 'your_username';
```

If you are upgrading an existing database (the column did not exist before),
add it first:

```sql
ALTER TABLE movietracker.users ADD COLUMN is_admin BOOLEAN NOT NULL DEFAULT FALSE;
```

Log out and log back in so the new flag is loaded into the browser's local
session.
