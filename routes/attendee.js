const express = require("express");
const router = express.Router();

// Loads the attendee home page with the site settings and published events
router.get("/", (req, res) => {
    // Gets the saved site settings
    const settingsQuery = `
        SELECT * FROM site_settings
        WHERE settings_id = 1
    `;

    // Gets all published events in date order
    const eventsQuery = `
        SELECT * FROM events
        WHERE status = 'published'
        ORDER BY event_date ASC
    `;

    global.db.get(settingsQuery, [], (err, settings) => {
        if (err) {
            console.error(err);
            return res.send("Error loading site settings");
        }

        if (!settings) {
            settings = {
                site_name: "Event Manager",
                site_description: "Welcome to the event booking site."
            };
        }

        global.db.all(eventsQuery, [], (err, events) => {
            if (err) {
                console.error(err);
                return res.send("Error loading published events");
            }

            res.render("attendee-home.ejs", {
                settings: settings,
                events: events
            });
        });
    });
});

// Loads a published event and displays its booking form
router.get("/event/:id", (req, res) => {
    const event_id = req.params.id;

    // Finds the published event matching the ID
    const query = `
        SELECT * FROM events
        WHERE event_id = ?
        AND status = 'published'
    `;

    global.db.get(query, [event_id], (err, event) => {
        if (err) {
            console.error(err);
            return res.send("Error loading event");
        }

        if (!event) {
            return res.send("Event not found or not published");
        }

        res.render("attendee-event.ejs", {
            event: event,
            error: null,
            formData: {
                attendee_name: "",
                full_price_quantity: 0,
                concession_quantity: 0
            },
            waitlistData: {
                attendee_name: "",
                full_price_quantity: 0,
                concession_quantity: 0
            }
        });
    });
});

// Checks ticket availability and saves the booking
router.post("/event/:id/book", (req, res) => {
    const event_id = req.params.id;
    const attendee_name = req.body.attendee_name;
    const full_price_quantity = Number(req.body.full_price_quantity);
    const concession_quantity = Number(req.body.concession_quantity);

    // Keeps the entered values if the form needs to be shown again
    const formData = {
        attendee_name: attendee_name,
        full_price_quantity: req.body.full_price_quantity,
        concession_quantity: req.body.concession_quantity
    };

    // Gets the event and its remaining ticket quantities
    const eventQuery = `
        SELECT * FROM events
        WHERE event_id = ?
        AND status = 'published'
    `;

    global.db.get(eventQuery, [event_id], (err, event) => {
        if (err) {
            console.error(err);
            return res.send("Error loading event");
        }

        if (!event) {
            return res.send("Event not found");
        }

        if (full_price_quantity > event.full_price_tickets) {
            return res.status(400).render("attendee-event.ejs", {
                event: event,
                error:
                    "Not enough tickets available.",
                formData: formData,
                waitlistData: {
                    attendee_name: "",
                    full_price_quantity: 0,
                    concession_quantity: 0
                }
            });
        }

        if (concession_quantity > event.concession_tickets) {
            return res.status(400).render("attendee-event.ejs", {
                event: event,
                error:
                    "Not enough concession tickets available. Only " +
                    event.concession_tickets +
                    " remaining.",
                formData: formData,
                waitlistData: {
                    attendee_name: "",
                    full_price_quantity: 0,
                    concession_quantity: 0
                }
            });
        }

        if (full_price_quantity + concession_quantity <= 0) {
            return res.status(400).render("attendee-event.ejs", {
                event: event,
                error: "Please book at least one ticket.",
                formData: formData,
                waitlistData: {
                    attendee_name: "",
                    full_price_quantity: 0,
                    concession_quantity: 0
                }
            });
        }

        const booked_at = new Date().toISOString();

        // Adds the booking to the database
        const bookingQuery = `
            INSERT INTO bookings (
                event_id,
                attendee_name,
                full_price_quantity,
                concession_quantity,
                booked_at
            )
            VALUES (?, ?, ?, ?, ?)
        `;

        const bookingValues = [
            event_id,
            attendee_name,
            full_price_quantity,
            concession_quantity,
            booked_at
        ];

        global.db.run(bookingQuery, bookingValues, function(err) {
            if (err) {
                console.error(err);
                return res.send("Error saving booking");
            }

            const booking_id = this.lastID;

            // Removes the booked tickets from the remaining quantities
            const updateTicketsQuery = `
                UPDATE events
                SET full_price_tickets = full_price_tickets - ?,
                    concession_tickets = concession_tickets - ?
                WHERE event_id = ?
            `;

            global.db.run(
                updateTicketsQuery,
                [full_price_quantity, concession_quantity, event_id],
                function(err) {
                    if (err) {
                        console.error(err);
                        return res.send("Error updating ticket quantities");
                    }

                    res.redirect("/attendee/booking/" + booking_id);
                }
            );
        });
    });
});

// Adds an attendee and their requested tickets to the waitlist
router.post("/event/:id/waitlist", (req, res) => {
    const event_id = req.params.id;
    const attendee_name = req.body.attendee_name;
    const full_price_quantity = Number(req.body.full_price_quantity);
    const concession_quantity = Number(req.body.concession_quantity);

    // Gets the published event matching the ID
    const eventQuery = `
        SELECT * FROM events
        WHERE event_id = ?
        AND status = 'published'
    `;

    global.db.get(eventQuery, [event_id], (err, event) => {
        if (err) {
            console.error(err);
            return res.send("Error loading event");
        }

        if (!event) {
            return res.send("Event not found");
        }

        if (
            !attendee_name ||
            !attendee_name.trim() ||
            Number.isNaN(full_price_quantity) ||
            Number.isNaN(concession_quantity) ||
            full_price_quantity < 0 ||
            concession_quantity < 0 ||
            full_price_quantity + concession_quantity <= 0
        ) {
            return res.status(400).render("attendee-event.ejs", {
                event: event,
                error: "Please enter your name and at least one valid ticket quantity",
                formData: {
                    attendee_name: "",
                    full_price_quantity: 0,
                    concession_quantity: 0
                },
                waitlistData: {
                    attendee_name: attendee_name || "",
                    full_price_quantity: req.body.full_price_quantity || 0,
                    concession_quantity: req.body.concession_quantity || 0
                }
            });
        }

        const joined_at = new Date().toISOString();

        // Saves the waitlist entry
        const waitlistQuery = `
            INSERT INTO waitlist (
                event_id,
                attendee_name,
                full_price_quantity,
                concession_quantity,
                status,
                joined_at
            )
            VALUES (?, ?, ?, ?, 'waiting', ?)
        `;

        const waitlistValues = [
            event_id,
            attendee_name.trim(),
            full_price_quantity,
            concession_quantity,
            joined_at
        ];

        global.db.run(waitlistQuery, waitlistValues, function(err) {
            if (err) {
                console.error(err);
                return res.send("Error joining waitlist");
            }

            res.render("waitlist-confirmation.ejs", {
                event: event,
                attendee_name: attendee_name.trim(),
                full_price_quantity: full_price_quantity,
                concession_quantity: concession_quantity
            });
        });
    });
});

// Loads the booking confirmation using the booking ID
router.get("/booking/:id", (req, res) => {
    const booking_id = req.params.id;

    // Gets the booking together with its event details
    const query = `
        SELECT bookings.*, events.title, events.event_date, events.event_time
        FROM bookings
        JOIN events ON bookings.event_id = events.event_id
        WHERE bookings.booking_id = ?
    `;

    global.db.get(query, [booking_id], (err, booking) => {
        if (err) {
            console.error(err);
            return res.send("Error loading booking confirmation");
        }

        if (!booking) {
            return res.send("Booking not found");
        }

        res.render("booking-confirmation.ejs", {
            booking: booking
        });
    });
});

module.exports = router;