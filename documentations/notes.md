## How to setup the project

### 1. Set up the database (MySQL 8.4 with Docker Compose)

Install Docker Desktop on your computer.
Once the Docker engine is running, the `TA-24B-2` container should appear.

### 2. Install Node.js

Install Node.js, which includes npm.

### 3. Install backend dependencies (MikroORM and NestJS)
```bash or VSC terminal
cd backend
npm ci
```

### 4. Install frontend dependencies (Vue 3 and PrimeVue)
```bash or VSC terminal
cd frontend
npm ci
```

## Database migrations and seed data

The backend no longer changes the database schema or inserts built-in data when it starts. Run migrations and the seeder explicitly from the `backend` folder.

For a fresh clone with an empty database:
```bash
cd backend
npm run db:migrate
npm run db:seed
```

For a database created by an earlier version of this project, back it up first, then run:
```bash
cd backend
npm run db:baseline
npm run db:migrate
npm run db:seed
```

`db:baseline` verifies that the existing schema matches the application tables from before order checkout was added, then records their existing migrations without changing application tables or data. It stops if the schemas differ or if it finds an unexpected migration history. Run it before `db:migrate` on an existing untracked database; otherwise the initial migration may try to create tables that already exist.

To intentionally drop and recreate all tables and load the default data, run `npm run db:fresh` from `backend`. **This deletes all data in the configured database.**

Available commands:
- `npm run db:migrate` applies pending migrations.
- `npm run db:seed` inserts any missing built-in movies, banners, cinemas, ratings, creators, and screenings.
- `npm run db:fresh` drops the schema, reapplies migrations, and runs the default seeder.
- `npm run db:baseline` adopts a matching existing schema without changing its data.

`ATTENTION FOR THE TEST GENERATION (FOR K6 TESTERS)`:
------------------------------------------------------------------------

To generate more movies and screenings for local load testing, set `MOVIE_COUNT` before running the generator from the `backend` folder. The default is approximately 100 movies. The resulting screening count depends on the generated schedules.
```powershell
$env:MOVIE_COUNT = "100"
npm run movies:generate
```

Database
P.S. On a fresh install, initialize the database once before starting the backend:
```bash or VSC terminal
    cd backend
    npm run db:migrate
    npm run db:seed
```



After `GET /movies` responds successfully, the launchers start the frontend. Once the frontend responds successfully, the site opens automatically in your browser: `http://localhost:5173/` in Developer Mode (falling back to `http://localhost:4300/` if port 5173 is unavailable) or `http://localhost:4173/` in Build Mode. If either service does not become ready within five minutes, the launcher reports an error.

The launchers explicitly enable editing only in Developer Mode. Build Mode starts the backend in production with editing disabled, even if the terminal environment has different settings. SQL debug queries are shown only in Developer Mode; errors and startup messages remain visible in Build Mode.



------------------------------------------------------------------------

## How to generate Faker movies

The project includes six built-in movies, and you can also generate Faker movies for the movie list. To create or refresh the generated movies and add any missing screenings, open a terminal, navigate to the backend folder with `cd backend` and run `npm run movies:generate`.

In the developer mode, you can simply edit or delete faker movies. They work as same as built-in movies on the main page.


From the repository root, install or synchronize dependencies with:

```bash
npm run setup
```

This checks each app's `package.json` and lock file, and runs `npm ci` only when dependencies are missing or those files changed. The launcher and app npm commands perform the same check automatically, including after a `git pull`.