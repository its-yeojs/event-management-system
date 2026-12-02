
# Event Management System

A web-based event management and ticket booking application developed as part of my university database coursework.

## Features

### Organiser
- Create, edit, publish and delete events.
- Manage ticket quantities and prices.
- View attendee bookings and waitlists.
- Release additional tickets through a randomised balloting system.
- Update website settings.

### Attendee
- Browse published events.
- Book full-price and concession tickets.
- Join waitlists when tickets are unavailable.
- View booking and waitlist confirmations.

## Tech Stack

- JavaScript
- Node.js
- Express.js
- SQLite
- EJS
- HTML and CSS

## Installation and Setup

### Requirements

- Node.js (v20.17.0 or above)
- npm (v8 or above)
- SQLite3 command-line tool

### 1. Install dependencies

Open a terminal in the project directory and run:

```bash
npm install
```

### 2. Initialise the database

This step is required for first-time setup. It creates the database tables and initial site settings using `db_schema.sql`.

For Windows:

```bash
npm run build-db-win
```

For macOS or Linux:

```bash
npm run build-db
```

**Note:**
- Windows users may need to update the SQLite executable path in `package.json` according to their local installation. The default path is `C:\sqlite\sqlite3.exe`.
- Do not skip database initialisation, as starting the application alone does not create the required tables.
- Only run this step for first-time database setup.

### 3. Start the application

```bash
npm start
```

Open http://localhost:3000 in your browser.

Once the dependencies are installed and the database is initialised, only `npm start` is required to run the application again.

## Screenshots

### Home Page
![Home Page](screenshots/homepage.png)

### Organiser Dashboard
![Organiser Dashboard](screenshots/organiserdashboard.png)

### Attendee Dashboard
![Attendee Dashboard](screenshots/attendeedashboard.png)

### Event Booking Page
![Event Booking Page](screenshots/eventpage.png)


## Acknowledgements

This project was developed as part of the CM2040 Databases, Networks and the Web coursework at the University of London, using a starter template provided by the university and originally authored by Simon Katan.
