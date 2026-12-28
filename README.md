# Bradar Cinema Kinoprojekt

## Introduction
This project is the **Bradar Cinema** website, inspired by Apollo Kino. It was created by Samir 'Miles' Cibis, Aleksander 'ThePanshurup' Kartuzov and Daniel Helmrosin.

This document describes which stacks were used in this project, what already works and guides how to setup & run a project below.

Below you can discover other documentations about the project:

- Bradar Cinema's feature list: [Feature List](documentations/feature-list.md)
- Project update logs: [Update Log](documentations/update-log.md)
- Bradar Cinema's Software Requirements Specification here: [Software Requirements Specification](documentations/SRS%20Documentation.md)
- Admin panel guide: [Administration Panel Guide](documentations/admin-manual.md)

## Stacks used
- Node.js
- NestJS
- MikroORM
- MySQL 8.4
- Vue 3 + Vite
- PrimeVue
- Faker

## How the project works
- The NestJS backend uses port 3000 by default and falls back to port 3100 if port 3000 is unavailable.
- MySQL runs with Docker Compose.
- MikroORM connects to MySQL and manages the database schema through migrations.
- A database migration seeds six movies and three banners for the home page.
- `GET /movies` returns details, ratings, and credits for active movies. `GET /movies/:id/screenings` returns upcoming screenings for the selected movie.
- The Vue and PrimeVue frontend loads movies from the backend and displays them as cards.
- Run `npm run movies:generate` from the backend directory to generate sample movies with Faker and display them on the home page.
- Users can search for movies and filter them by genre. **Movie details** shows information such as the cast and a trailer when available. **Choose showtime** opens the **Buy tickets** page.
- On the **Buy tickets** page, users choose a movie, cinema, date, screening, and available seats. They can add tickets to the cart and review their selections at checkout before completing a test payment.
- After checkout, the selected seats become occupied. Users can find their tickets in **Account** and scan a ticket's QR code to open its details. The site also sends receipts with QR codes when SMTP is configured.
- Users can apply eligible promo codes to ticket and voucher orders at checkout.
- On the **Vouchers** page, users can browse vouchers, gift cards, and available seasonal offers. Purchased vouchers appear in **Account** on the browser used to place the order.
- On the **Bradar Club** page, users can read about membership and apply for a digital or physical card. Staff review applications, and approved applicants receive a member code by email when mail delivery is configured.
- In developer mode (`npm run dev`), users can add, edit, and delete movies and banners on the home page and edit occupied seats on the **Buy tickets** page. These controls are hidden in build mode.



## How to set up the project

### 1. Setup requirements

- [Node.js](https://nodejs.org/en/download) 24 and npm 10 or later.
- [Docker](https://www.docker.com/products/docker-desktop/) with Docker Compose. On Windows or macOS, you can use Docker Desktop.

### 2. Start Docker

Start Docker and wait for its engine to be ready. The project runs MySQL 8.4 in a container named `apollo-kino-mysql`.

P.S. The launcher starts this container automatically.

### 3. Launch the project

#### Launcher run

With Docker running, open the launcher for your operating system and choose Developer Mode or Build Mode.

On a fresh checkout, the launcher starts MySQL, installs the backend and frontend dependencies, applies the database migrations, and starts the site.

See [How to run the project](#how-to-run-the-project) for the launcher commands.

#### Manual setup

For manual startup, run this command from the repository root to install or synchronize the backend and frontend dependencies:

```bash
npm run setup
```

Then follow the manual startup instructions below. On a fresh database, migrations create the schema and add the built-in movies and banners.

### 4. Manage database migrations and generate sample movies

#### Database migrations

Run these first three commands from the directory shown below, with MySQL running:

| Command | Directory | What it does |
| --- | --- | --- |
| `npm run db:migrate` | Repository root | Applies pending migrations. The launcher runs this automatically. |
| `npm run db:generate` | Repository root | Creates a migration when entity definitions differ from the committed schema snapshot. |
| `npm run db:check` | Repository root | Checks that the entity definitions match the committed schema snapshot. |
| `npm run db:seed` | `backend` | Restores missing built-in catalog entries and populates related data, including screenings. |
| `npm run db:baseline` | `backend` | Checks an existing database without migration tracking and records the migrations that match its schema. |
| `npm run db:fresh` | `backend` | Deletes all data in the configured database, then reapplies migrations and runs the seeder. |

To log SQL queries, set `DB_DEBUG=true` in the backend environment.

#### Sample movies with Faker

With MySQL running and migrations applied, run `npm run movies:generate` from the repository root. This creates or refreshes the sample movie catalog and generates screening data. Running the generator again overwrites edits to generated movies. You can edit or delete them on the home page in Developer Mode.

The default is 100 sample movies. To generate a different number for local load testing, set `MOVIE_COUNT`. The number of screenings depends on the generated schedules.

**PowerShell terminal**

```powershell
$env:MOVIE_COUNT = "200"
npm run movies:generate
```

**Bash or Zsh terminal**

```bash
MOVIE_COUNT=200 npm run movies:generate
```

## How to run the project:

### 1. Choose a launcher for your OS & a project run mode

#### Available operational systems:

**Windows:**
```powershell
.\launchers\start.bat
```

**Linux:**
```bash
sh launchers/start.sh
```

**macOS:**
```zsh
zsh launchers/start.command
```

#### Project run modes:

- **Developer mode:** choose a *'Developer mode'* in the launcher or add `dev` parameter at the end of the command
- **Build mode:** choose a *'Build mode'* in the launcher or add `build` parameter at the end of the command

For example: `.\launchers\start.bat dev` - Runs a project in developer mode on Windows


### 2. Bradar Cinema Software CLI (BCS CLI)

Run this command once to register the `bc` command:
```bash
npm link
```

Bradar Cinema Software CLI commands:
```text
bc start   Open the mode selector
bc root    Show the project directory used by bc
bc docker  Open Docker Desktop (for Windows and macOS)
bc dev     Start Developer Mode
bc build   Start Build Mode
bc admin   Open the administration panel (requires to run bc dev/build first)
bc stop    Stop the project
bc restart Stop and relaunch the project in its last mode
bc switch  Stop and relaunch the project in the other mode (build or dev)
bc help    Show all available commands
```

The Bradar Cinema Software CLI resolves the project from the current directory or its parent folders, not from the folder where the global `bc` link was installed. Run `bc root` to verify which project a command will use.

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

2. Apply database migrations and start the backend
```bash
cd backend
npm run db:migrate
npm run dev
```

3. Start the frontend
```bash
cd frontend
npm run dev
```

#### Build mode run

1. Start the database
```bash
docker compose up -d --wait
```

2. Apply database migrations and start the backend
```bash
cd backend
npm run db:migrate
npm run build
npm start
```

3. Build and preview the frontend
```bash
cd frontend
npm run build
npm run preview
```

### Attention!

1. Keep the terminal open while the project is running, otherwise the project won't work.
2. Recommended to open the frontend and backend folders separately in two VS Code terminals for debugging. 
3. When you are closing the website, the terminal and the Docker container are still working. To stop the project, run `bc stop` in another terminal.
4. For manual startup, run `npm run setup` from the repository root after a fresh clone or when dependencies need repair. Launchers & Bradar Cinema Software CLI commands synchronize dependencies automatically.

## How to open scanned tickets on a phone

The frontend prints the LAN address used in ticket QR links. Open the site and scan its ticket QR code from a phone on the same local network. If Windows Firewall asks, allow Node.js on the trusted local network.

If everything has been done correctly, the ticket informatiom should appear on the phone when the QR code is scanned.
