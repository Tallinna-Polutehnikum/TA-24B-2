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
- Faker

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
- In build mode, users can see how the website looks from regular side.
- In developer mode (`npm run dev`), administrators can add, edit, and delete movies and banners on the main page. They can also edit occupied seats for a screening on the **Buy tickets** page.

## Feature list

### Done
- Movie lists with movie cards
- Slideshow banners on the home page
- Screening selection and seat picker
- Options to add, edit and delete movies and banners in developer mode
- Option to edit occupied seats for a screening in developer mode
- Screening schedules
- Dark and light themes
- Cross-platform support (Windows, Linux & macOS)
- Background music and some SFXs on the website
- Checkout and ticket payments
- Sending tickets by email or as QR codes
- Bradar club benefits and application

### Undone or planned
- Different languages
- User accounts and customization

------------------------------------------------------------------------

## How to setup the project

From the repository root, install or synchronize dependencies with:

```bash
npm run setup
```

This checks each app's `package.json` and lock file, and runs `npm ci` only when dependencies are missing or those files changed. The launcher and app npm commands perform the same check automatically, including after a `git pull`.

------------------------------------------------------------------------

## How to run the project:

### 1. Choose a launcher for your OS & a project run mode

#### Available operational systems:

- **Windows:** open `start.bat` or run `.\start.bat` in the terminal
- **Linux:** open `start.sh` or run `sh start.sh` in the terminal
- **macOS:** open `start.command` or run `sh start.command` in the terminal

#### Project run modes:

- **Developer mode:** choose a *'Developer mode'* in the launcher or add `dev` parameter at the end of the command
- **Build mode:** choose a *'Build mode'* in the launcher or add `dev` parameter at the end of the command

For example: `.\start.bat dev` - Runs a project in developer mode on Windows

#### Open scanned tickets on a phone

Start the project with its launcher. The frontend prints the LAN address used in ticket QR links. Open the site and scan its ticket QR code from a phone on the same local network. If Windows Firewall asks, allow Node.js on the trusted local network.

### 2. Bradar Cinema CLI

Run this command once to register the `bc` command:
```bash
npm link
```

Bradar Cinema CLI commands:
```text
bc start   Open the mode selector
bc root    Show the project directory used by bc
bc docker  Open Docker Desktop (for Windows and macOS)
bc dev     Start Developer Mode
bc build   Start Build Mode
bc stop    Stop the project
bc restart Stop and relaunch the project in its last mode
bc switch  Stop and relaunch the project in the other mode (build or dev)
bc help    Show all available commands
```

The CLI resolves the project from the current directory or its parent folders, not from the folder where the global `bc` link was installed. Run `bc root` to verify which project a command will use.

#### Attention!

The launcher saves the selected mode when the backend starts. Before using `bc restart` or `bc switch` for the first time, launch the project with `bc start`, `bc dev`, or `bc build` to save a mode.

If `bc` is not recognized after linking, open a new terminal and try again.

Run `bc docker` and wait for Docker Desktop to show that the engine is running before starting the project.

Run `npm run db:generate` from the repository root after changing entity definitions. It creates a migration only when entity definitions differ from the committed schema snapshot; `No changes required, schema is up-to-date` means there is no migration to create. Use `npm run db:check` to verify that the committed schema snapshot matches the entities. Applying migrations adds any missing built-in movies and banners. For SQL query logging, set `DB_DEBUG=true` in the backend environment.

### 3. Manual project run

#### Developer mode run

1. Start the database
```bash
docker compose up -d --wait
```

2. Apply database migrations
```bash
cd backend
npm run db:migrate
```

P.S. For an existing database created before migration tracking was enabled, run `npm run db:baseline` once before `npm run db:migrate`.

3. Start the backend
```bash
cd backend
$env:NODE_ENV="development"
$env:ALLOW_EDITING="true"
npm run dev
```

4. Start the frontend
```bash
cd frontend
npm run dev
```

#### Build mode run

1. Start the database
```bash
docker compose up -d --wait
```

2. Apply database migrations
```bash
cd ..\TA-24B-2\backend
npm run db:migrate
```

P.S. For an existing database created before migration tracking was enabled, run `npm run db:baseline` once before `npm run db:migrate`.

3. Build and start the backend
```bash
cd ..\TA-24B-2\backend
npm run build
$env:NODE_ENV="production"
npm start
```

4. Build and preview the frontend
```bash
cd ..\TA-24B-2\frontend
npm run build
npm run preview
```
------------------------------------------------------------------------

## Attention!

1. Keep the terminal open while the project is running, otherwise the project won't work. 
2. When you are closing the website, the terminal and the Docker container are still working. To stop the project, run `bc stop` in another terminal.
3. For manual startup, run `npm run setup` from the repository root after a fresh clone or when dependencies need repair. The launcher and app commands also synchronize dependencies automatically. Open the frontend and backend folders separately in two VS Code terminals for debugging.

## Other Documentation 

- [Software Requirements Specification](documentations/SRS%20Documentation.md)
- [Update Log](update-log.md)
