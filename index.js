/**
 * index.js
 * This is your main app entry point
 */

// Set up Express and EJS
const express = require("express");
const app = express();
const port = 3000;

// Read data submitted through HTML forms
app.use(express.urlencoded({ extended: true }));

app.set("view engine", "ejs"); // set the app to use EJS for rendering
app.use(express.static(__dirname + "/public")); // set location of static files

// Set up SQLite
// Items in the global namespace are accessible throughout the Node application
const sqlite3 = require("sqlite3").verbose();

global.db = new sqlite3.Database("./database.db", function(err) {
    if (err) {
        console.error(err);
        process.exit(1); // bail out because the database connection failed
    } else {
        console.log("Database connected");
        global.db.run("PRAGMA foreign_keys=ON"); // enable foreign key constraints
    }
});

// Display the main home page.
// Input: GET request to /.
// Output: renders home.ejs.
app.get("/", (req, res) => {
    res.render("home.ejs");
});

// Add organiser routes
const organiserRoutes = require("./routes/organiser");
app.use("/organiser", organiserRoutes);

// Add attendee routes
const attendeeRoutes = require("./routes/attendee");
app.use("/attendee", attendeeRoutes);

// Make the web application listen for HTTP requests
app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
});