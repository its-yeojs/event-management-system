const express = require("express");
const router = express.Router();

// Loads the organiser page with the settings, drafts and published events
router.get("/", (req, res) => {
    const settingsQuery = `
        SELECT * FROM site_settings
        WHERE settings_id = 1
    `;

    const draftQuery = `
        SELECT * FROM events
        WHERE status = 'draft'
        ORDER BY created_at DESC
    `;

    const publishedQuery = `
        SELECT * FROM events
        WHERE status = 'published'
        ORDER BY published_at DESC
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

        global.db.all(draftQuery, [], (err, draftEvents) => {
            if (err) {
                console.error(err);
                return res.send("Error loading draft events");
            }

            global.db.all(publishedQuery, [], (err, publishedEvents) => {
                if (err) {
                    console.error(err);
                    return res.send("Error loading published events");
                }

                res.render("organiser-home.ejs", {
                    settings: settings,
                    draftEvents: draftEvents,
                    publishedEvents: publishedEvents
                });
            });
        });
    });
});

// Creates a blank draft and opens its edit page
router.post("/create", (req, res) => {
    const created_at = new Date().toISOString();
    const modified_at = new Date().toISOString();

    const query = `
        INSERT INTO events (
            title,
            description,
            event_date,
            event_time,
            full_price_tickets,
            full_price_cost,
            concession_tickets,
            concession_cost,
            status,
            created_at,
            modified_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
    `;

    const values = [
        "New Event",
        "Enter event description here",
        "",
        "",
        0,
        0,
        0,
        0,
        created_at,
        modified_at
    ];

    global.db.run(query, values, function(err) {
        if (err) {
            console.error(err);
            return res.send("Error creating event");
        }

        res.redirect("/organiser/edit/" + this.lastID);
    });
});

// Loads the selected event into the edit form
router.get("/edit/:id", (req, res) => {
    const event_id = req.params.id;

    const query = `
        SELECT * FROM events
        WHERE event_id = ?
    `;

    global.db.get(query, [event_id], (err, event) => {
        if (err) {
            console.error(err);
            return res.send("Error loading event");
        }

        if (!event) {
            return res.send("Event not found");
        }

        res.render("edit-event.ejs", {
            event: event
        });
    });
});

// Updates the selected event using the submitted form values
router.post("/edit/:id", (req, res) => {
    const event_id = req.params.id;

    const title = req.body.title;
    const description = req.body.description;
    const event_date = req.body.event_date;
    const event_time = req.body.event_time;
    const full_price_tickets = req.body.full_price_tickets;
    const full_price_cost = req.body.full_price_cost;
    const concession_tickets = req.body.concession_tickets;
    const concession_cost = req.body.concession_cost;

    const modified_at = new Date().toISOString();

    const query = `
        UPDATE events
        SET title = ?,
            description = ?,
            event_date = ?,
            event_time = ?,
            full_price_tickets = ?,
            full_price_cost = ?,
            concession_tickets = ?,
            concession_cost = ?,
            modified_at = ?
        WHERE event_id = ?
    `;

    const values = [
        title,
        description,
        event_date,
        event_time,
        full_price_tickets,
        full_price_cost,
        concession_tickets,
        concession_cost,
        modified_at,
        event_id
    ];

    global.db.run(query, values, function(err) {
        if (err) {
            console.error(err);
            return res.send("Error updating event");
        }

        res.redirect("/organiser");
    });
});

// Deletes an event and its linked bookings and waitlist entries
router.post("/delete/:id", (req, res) => {
    const event_id = req.params.id;

    const deleteBookingsQuery = `
        DELETE FROM bookings
        WHERE event_id = ?
    `;

    const deleteWaitlistQuery = `
        DELETE FROM waitlist
        WHERE event_id = ?
    `;

    const deleteEventQuery = `
        DELETE FROM events
        WHERE event_id = ?
    `;

    global.db.run(deleteBookingsQuery, [event_id], function(err) {
        if (err) {
            console.error(err);
            return res.send("Error deleting event bookings");
        }

        global.db.run(deleteWaitlistQuery, [event_id], function(err) {
            if (err) {
                console.error(err);
                return res.send("Error deleting event waitlist");
            }

            global.db.run(deleteEventQuery, [event_id], function(err) {
                if (err) {
                    console.error(err);
                    return res.send("Error deleting event");
                }

                res.redirect("/organiser");
            });
        });
    });
});

// Changes a draft event to published
router.post("/publish/:id", (req, res) => {
    const event_id = req.params.id;
    const published_at = new Date().toISOString();
    const modified_at = new Date().toISOString();

    const query = `
        UPDATE events
        SET status = 'published',
            published_at = ?,
            modified_at = ?
        WHERE event_id = ?
    `;

    global.db.run(query, [published_at, modified_at, event_id], function(err) {
        if (err) {
            console.error(err);
            return res.send("Error publishing event");
        }

        res.redirect("/organiser");
    });
});

// Loads the current site settings
router.get("/settings", (req, res) => {
    const query = `
        SELECT * FROM site_settings
        WHERE settings_id = 1
    `;

    global.db.get(query, [], (err, settings) => {
        if (err) {
            console.error(err);
            return res.send("Error loading site settings");
        }

        if (!settings) {
            // Adds default settings if the table is empty
            const insertQuery = `
                INSERT INTO site_settings (
                    site_name,
                    site_description
                )
                VALUES (?, ?)
            `;

            global.db.run(
                insertQuery,
                [
                    "Event Manager",
                    "Welcome to the event booking site."
                ],
                function(err) {
                    if (err) {
                        console.error(err);
                        return res.send(
                            "Error creating default site settings"
                        );
                    }

                    res.render("settings.ejs", {
                        settings: {
                            settings_id: this.lastID,
                            site_name: "Event Manager",
                            site_description:
                                "Welcome to the event booking site."
                        }
                    });
                }
            );
        } else {
            res.render("settings.ejs", {
                settings: settings
            });
        }
    });
});

// Updates the site name and description
router.post("/settings", (req, res) => {
    const site_name = req.body.site_name;
    const site_description = req.body.site_description;

    // Stops empty values from being saved
    if (
        !site_name ||
        !site_name.trim() ||
        !site_description ||
        !site_description.trim()
    ) {
        return res.status(400).send(
            "Site name and description are required."
        );
    }

    const query = `
        UPDATE site_settings
        SET site_name = ?,
            site_description = ?
        WHERE settings_id = 1
    `;

    global.db.run(
        query,
        [site_name.trim(), site_description.trim()],
        function(err) {
            if (err) {
                console.error(err);
                return res.send("Error updating site settings");
            }

            res.redirect("/organiser");
        }
    );
});

// Loads an event with its bookings and waitlist
router.get("/bookings/:id", (req, res) => {
    const event_id = req.params.id;

    const eventQuery = `
        SELECT * FROM events
        WHERE event_id = ?
    `;

    const bookingsQuery = `
        SELECT * FROM bookings
        WHERE event_id = ?
        ORDER BY booked_at DESC
    `;

    const waitlistQuery = `
        SELECT * FROM waitlist
        WHERE event_id = ?
        AND status = 'waiting'
        ORDER BY joined_at ASC
    `;

    global.db.get(eventQuery, [event_id], (err, event) => {
        if (err) {
            console.error(err);
            return res.send("Error loading event");
        }

        if (!event) {
            return res.send("Event not found");
        }

        global.db.all(bookingsQuery, [event_id], (err, bookings) => {
            if (err) {
                console.error(err);
                return res.send("Error loading bookings");
            }

            global.db.all(waitlistQuery, [event_id], (err, waitlist) => {
                if (err) {
                    console.error(err);
                    return res.send("Error loading waitlist");
                }

                res.render("organiser-bookings.ejs", {
                    event: event,
                    bookings: bookings,
                    waitlist: waitlist
                });
            });
        });
    });
});

// Runs the waitlist ballot using the released tickets
router.post("/waitlist/:eventId/draw", (req, res) => {
    const event_id = req.params.eventId;
    const released_full_price = Number(req.body.released_full_price);
    const released_concession = Number(req.body.released_concession);

    // Stops invalid ticket amounts from being used
    if (
        !Number.isInteger(released_full_price) ||
        !Number.isInteger(released_concession) ||
        released_full_price < 0 ||
        released_concession < 0 ||
        released_full_price + released_concession <= 0
    ) {
        return res.status(400).send(
            "Please release at least one valid ticket"
        );
    }

    const eventQuery = `
        SELECT * FROM events
        WHERE event_id = ?
    `;

    const waitlistQuery = `
        SELECT * FROM waitlist
        WHERE event_id = ?
        AND status = 'waiting'
    `;

    global.db.get(eventQuery, [event_id], (err, event) => {
        if (err) {
            console.error(err);
            return res.send("Error loading event");
        }

        if (!event) {
            return res.send("Event not found");
        }

        global.db.all(waitlistQuery, [event_id], (err, entries) => {
            if (err) {
                console.error(err);
                return res.send("Error loading waitlist");
            }

            let remainingFull = released_full_price;
            let remainingConcession = released_concession;
            const booked_at = new Date().toISOString();

            // Tracks how many tickets each entry receives
            const awarded = {};

            entries.forEach(function(entry) {
                awarded[entry.waitlist_id] = {
                    full: 0,
                    concession: 0
                };
            });

            // Randomises the order of the entries
            function shuffle(list) {
                for (let i = list.length - 1; i > 0; i--) {
                    const randomIndex = Math.floor(
                        Math.random() * (i + 1)
                    );

                    const temp = list[i];
                    list[i] = list[randomIndex];
                    list[randomIndex] = temp;
                }
            }

            // Adds any unused released tickets back to the event
            function finishBallot() {
                const updateEventQuery = `
                    UPDATE events
                    SET full_price_tickets =
                            full_price_tickets + ?,
                        concession_tickets =
                            concession_tickets + ?
                    WHERE event_id = ?
                `;

                global.db.run(
                    updateEventQuery,
                    [
                        remainingFull,
                        remainingConcession,
                        event_id
                    ],
                    (err) => {
                        if (err) {
                            console.error(err);
                            return res.send(
                                "Error updating remaining tickets"
                            );
                        }

                        res.redirect(
                            "/organiser/bookings/" + event_id
                        );
                    }
                );
            }

            // Runs rounds until there are no tickets or requests left
            while (
                remainingFull > 0 ||
                remainingConcession > 0
            ) {
                // Keeps entries that still need at least one ticket
                const stillWaiting = entries.filter(function(entry) {
                    const entryAward = awarded[entry.waitlist_id];

                    const wantsFull =
                        entry.full_price_quantity -
                            entryAward.full >
                        0;

                    const wantsConcession =
                        entry.concession_quantity -
                            entryAward.concession >
                        0;

                    return wantsFull || wantsConcession;
                });

                if (stillWaiting.length === 0) {
                    break;
                }

                // Uses a different random order for each round
                shuffle(stillWaiting);

                let allocatedThisRound = false;

                stillWaiting.forEach(function(entry) {
                    const entryAward = awarded[entry.waitlist_id];

                    const wantsFull =
                        entry.full_price_quantity -
                        entryAward.full;

                    const wantsConcession =
                        entry.concession_quantity -
                        entryAward.concession;

                    // Gives at most one ticket of each type per round
                    const fullGiven = Math.min(
                        wantsFull,
                        remainingFull,
                        1
                    );

                    const concessionGiven = Math.min(
                        wantsConcession,
                        remainingConcession,
                        1
                    );

                    if (
                        fullGiven > 0 ||
                        concessionGiven > 0
                    ) {
                        entryAward.full += fullGiven;
                        entryAward.concession += concessionGiven;

                        remainingFull -= fullGiven;
                        remainingConcession -= concessionGiven;

                        allocatedThisRound = true;
                    }
                });

                // Stops if nobody needs the remaining ticket types
                if (!allocatedThisRound) {
                    break;
                }
            }

            // Saves each ballot result before moving to the next entry
            function saveResults(index) {
                if (index >= entries.length) {
                    return finishBallot();
                }

                const entry = entries[index];

                const fullGiven =
                    awarded[entry.waitlist_id].full;

                const concessionGiven =
                    awarded[entry.waitlist_id].concession;

                // Skips an entry if it received no tickets
                if (
                    fullGiven === 0 &&
                    concessionGiven === 0
                ) {
                    return saveResults(index + 1);
                }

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
                    entry.attendee_name,
                    fullGiven,
                    concessionGiven,
                    booked_at
                ];

                global.db.run(
                    bookingQuery,
                    bookingValues,
                    (err) => {
                        if (err) {
                            console.error(err);
                            return res.send(
                                "Error creating ballot booking"
                            );
                        }

                        const fullStillWanted =
                            entry.full_price_quantity -
                            fullGiven;

                        const concessionStillWanted =
                            entry.concession_quantity -
                            concessionGiven;

                        let newStatus = "waiting";

                        if (
                            fullStillWanted === 0 &&
                            concessionStillWanted === 0
                        ) {
                            newStatus = "won";
                        }

                        const updateWaitlistQuery = `
                            UPDATE waitlist
                            SET full_price_quantity = ?,
                                concession_quantity = ?,
                                status = ?
                            WHERE waitlist_id = ?
                        `;

                        // Saves the quantities still needed by the attendee
                        global.db.run(
                            updateWaitlistQuery,
                            [
                                fullStillWanted,
                                concessionStillWanted,
                                newStatus,
                                entry.waitlist_id
                            ],
                            (err) => {
                                if (err) {
                                    console.error(err);
                                    return res.send(
                                        "Error updating waitlist"
                                    );
                                }

                                saveResults(index + 1);
                            }
                        );
                    }
                );
            }

            if (entries.length === 0) {
                return finishBallot();
            }

            saveResults(0);
        });
    });
});

module.exports = router;