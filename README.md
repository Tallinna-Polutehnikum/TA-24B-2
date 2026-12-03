# Bradar Cinema Kinoprojekt

## Introduction
This project is the **Bradar Cinema** website, inspired by Apollo Kino. It was created by Samir 'Miles' Cibis, Aleksander 'ThePanshurup' Kartuzov and Daniel Helmrosin.

This document describes which stacks were used in this project, what already works, feature list and guides how to install and run a project below.

You can see update logs in the `update-log.md` file.

You can discover Bradar Cinema's Software Requirements Specification in the `SRS Documentation.md` file.

## Stacks used
- Node.js
- NestJS
- MikroORM
- MySQL 8.4
- Vue 3 + Vite
- PrimeVue

## What already works
- NestJS backend starts on port 3000.
- MySQL runs with Docker Compose.
- MikroORM connects to MySQL and creates and uses the `movie` table.
- The backend seeds six built-in movies and three built-in banners for the main page.
- `GET /movies` returns active movie details, ratings, and creators; `GET /movies/:id/screenings` returns that movie's upcoming screenings when requested by the ticket picker.
- The Vue and PrimeVue frontend loads movies from the backend and displays them as cards.
- Faker-generated movies can be created with a single terminal command and are displayed on the main page.
- Movie cards show each movie's title, genre, duration, rating, description, and cast. Click **Movie details** to view the trailer. The **Choose showtime** button opens the **Buy tickets** page.
- On the **Buy tickets** page, users choose a movie, cinema, date, screening (time, hall, and language) and seat/-s. The checkout displays the selected details.
- In developer mode (`npm run dev`), administrators can add, edit, and delete movies and banners on the main page. They can also edit occupied seats for a screening on the **Buy tickets** page.

## Feature list

### Done
- Movie list with movie cards
- Slideshow banners on the home page
- Screening selection and seat picker
- Options to add, edit and delete movies and banners in developer mode
- Option to edit occupied seats for a screening in developer mode
- Screening schedules
- Dark and light themes
- Cross-platform support (Windows, Linux & macOS)
- Background music and some SFXs on the website

### Undone or planned
- Checkout and ticket payments
- Sending tickets by email or as QR codes
- Bradar club benefits and application
- Movie lists by genre
- Different languages
- User accounts and customization

------------------------------------------------------------------------

## How to install the project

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

To generate more movies and screenings for local load testing, set `MOVIE_COUNT` before running the generator from the `backend` folder. The default is approximately 20 movies. The resulting screening count depends on the generated schedules.
```powershell
$env:MOVIE_COUNT = "100"
npm run movies:generate
```

------------------------------------------------------------------------

## How to run the project in developer mode

### 1. Start the database
```bash or VSC terminal
    docker compose up -d --wait
```

P.S. On a fresh install, initialize the database once before starting the backend:
```bash or VSC terminal
    cd backend
    npm run db:migrate
    npm run db:seed
```

### 2. Start the backend
```bash or VSC terminal
    cd backend
    $env:NODE_ENV="development"
    $env:ALLOW_EDITING="true"
    npm run dev
```

### 3. Start the frontend
```bash or VSC terminal
    cd frontend
    npm run dev
```

### Launcher Startup on Windows

To start developer mode, open `start.bat` or run `.\start.bat` in the terminal, then choose **Developer Mode**.

### Launcher Startup on Linux

To start developer mode, open `start.sh` or run `sh start.bat` in the terminal, then choose **Developer Mode**.

### Launcher Startup on macOS

To start developer mode, open `start.command` or run `sh start.command` in the terminal, then  choose **Developer Mode**.

-------------------------------------------------------------------------

## How to run the project in build mode (for regular users)

### 1. Start the database
```bash or VSC terminal
    docker compose up -d --wait
```

### 2. Build and start the backend
```bash in backend folder:
    cd ..\TA-24B-2\backend
    npm run build
    $env:NODE_ENV="production"
    npm start
```

### 3. Build and preview the frontend
```bash in frontend folder:
    cd ..\TA-24B-2\frontend
    npm run build
    npm run preview
```

### Launcher Startup on Windows

To start build mode, open `start.bat` or run `.\start.bat` in the terminal, then choose **Build Mode**.

### Launcher Startup on Linux

To start build mode, open `start.sh` or run `sh start.sh` in the terminal, then  choose **Build Mode**.

### Launcher Startup on macOS

To start build mode, open `start.command` or run `sh start.command` in the terminal, then choose **Build Mode**.

------------------------------------------------------------------------

## Attention!
1. If you are using a launcher, don't close the backend and frontend terminal windows after choosing a mode. They both will minimize after running the project.
2. For manual startup, install dependencies in both `backend` and `frontend` with `npm ci`. If the dependencies become corrupted, rerun `npm ci` in the affected folder. Also open the frontend and backend folders separatly in two VSC terminals.

After `GET /movies` responds successfully, the launchers minimize the backend terminal and start the frontend. Once the frontend responds successfully, its terminal is minimized and the site opens automatically in your browser: `http://localhost:5173/` in Developer Mode or `http://localhost:4173/` in Build Mode. If either service does not become ready within two minutes, the launcher reports an error.

The launchers explicitly enable editing only in Developer Mode. Build Mode starts the backend in production with editing disabled, even if the terminal environment has different settings. SQL debug queries are shown only in Developer Mode; errors and startup messages remain visible in Build Mode.

------------------------------------------------------------------------

## How to generate Faker movies

The project includes six built-in movies, and you can also generate Faker movies for the movie list. To create or refresh the generated movies and add any missing screenings, open a terminal, navigate to the backend folder with `cd backend` and run `npm run movies:generate`.

In the developer mode, you can simply edit or delete faker movies. They work as same as built-in movies on the main page.