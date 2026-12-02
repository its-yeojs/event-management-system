-- Makes sure foreign key constraints are followed
PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

-- Stores the website settings
CREATE TABLE IF NOT EXISTS site_settings (
    settings_id INTEGER PRIMARY KEY AUTOINCREMENT,
    site_name TEXT NOT NULL,
    site_description TEXT NOT NULL
);

-- Stores all events
CREATE TABLE IF NOT EXISTS events (
    event_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    event_date TEXT NOT NULL,
    event_time TEXT NOT NULL,
    full_price_tickets INTEGER NOT NULL,
    full_price_cost REAL NOT NULL,
    concession_tickets INTEGER NOT NULL,
    concession_cost REAL NOT NULL,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    modified_at TEXT NOT NULL,
    published_at TEXT
);

-- Stores attendee bookings
CREATE TABLE IF NOT EXISTS bookings (
    booking_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    attendee_name TEXT NOT NULL,
    full_price_quantity INTEGER NOT NULL,
    concession_quantity INTEGER NOT NULL,
    booked_at TEXT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events(event_id)
);

-- Adds the starting site settings used by the website
INSERT INTO site_settings (
    settings_id,
    site_name,
    site_description
)
VALUES (
    1,
    'Event Manager',
    'Welcome to the event booking site.'
);

-- Stores attendees waiting for tickets
CREATE TABLE IF NOT EXISTS waitlist (
    waitlist_id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    attendee_name TEXT NOT NULL,
    full_price_quantity INTEGER NOT NULL,
    concession_quantity INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'waiting',
    joined_at TEXT NOT NULL,
    FOREIGN KEY (event_id) REFERENCES events(event_id)
);

COMMIT;