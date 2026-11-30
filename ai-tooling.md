# AI Tooling Summary

## Tool used

**Claude.ai, via chat interface.** I did not use an AI-powered IDE or an agentic coding tool such as Cursor, Codex or Claude Code. All AI-generated code was produced in chat, 
downloaded as a project archive, and run and tested locally on my own machine using MS VBCode, PGAdmin, and Mozilla Firefox Developer to verify code scripting per each file in MS Windows.

## How I used it

1. ***Planning and scaffolding from the SRS.*** I gave Claude.ai the Software Requirements Specification and asked it to generate the code for the project. 
It produced a Vite + React (JSX) front-end, a Flask back-end, and a PostgreSQL data model, organized into separate `frontend/` and `backend/` folders with a README.
2. ***Front end.*** Claude.ai generated the five specified page templates (Home, Menu, Reservations, About Us, Gallery), a shared layout navigation, 
the reservation and newsletter forms with client-side 
form validation, a lightbox functionality, and a CSS single file stylesheet using Flexbox and Grid for responsive layout.
3. ***Back end and reservation logic.*** Claude generated the Flask API (reservations, newsletter signup, menu), server-side validation, 
and the booking logic: it checks table availability for the requested time, assigns a random free table out of 30, and returns a confirmation 
or a "pick another time" message. It also added a PostgreSQL exclusion constraint so the database itself rejects overlapping bookings of the same table, 
plus a small password-protected admin area and automated tests.
4. ***Database schema.*** I asked Claude for PostgreSQL table definitions from the SRS. It produced `schema.sql` (located on the root of the directory for reference), 
which matches the Flask models and seeds the starting menu.
5. ***Debugging and setup help.*** I used Claude to troubleshoot problems I hit while running the project locally (see below).
6. ***Documentation.*** Claude helped me revise the project summary. I reviewed and edited them.

## What worked well

- Starting from the SRS produced a well-organized project quickly, with the front-end, back-end and database already wired together.
- The booking logic handled the many parts of the requirement, including conflicting booking times and simultaneous requests for the same table, 
rather than only the simple case.
- Claude explained errors clearly as I was troubleshooting and gave well explained commands for my setup when in question, which made the local environment 
problems well understood on the approach to fix.
- Having the SQL schema generated separately let me set up PostgreSQL on my own and show the tables directly in pgAdmin without having to manually 
notate a database schema via manual notation piece by piece.

## What did not work, or needed fixing

- ***Blank page on first run.*** I opened `frontend/index.html` directly, so the browser could not load `main.jsx`. The fix was to run the Vite dev server (`npm run dev`) 
and use `http://localhost:5173`. This was a mistake in how I started the app, not a bug in the code, but the instructions were not clear enough about it.
- ***Images.*** The generated site used placeholder blocks where photos belong. I added the provided image files and additions myself: I used GIMP to edit 
additional free stock images to add into the gallery as long as providing the correct source path so the images can all load properly
- ***`flask run` could not find the app.*** I ran it from the project root, but the entry point is `backend/run.py`. The fix was to run it from the `backend/` folder with `python run.py`.
- ***PostgreSQL authentication.*** Connecting to my local PostgreSQL in pgAdmin failed with a password authentication error, and I had to reset the `postgres` user's password. 
The AI-generated setup instructions assumed the database was already running and configured, so I needed extra help with this step. I also had to update my `pg_hba.conf` file to use trust 
temporarily to update my password in windows cmd terminal and then switch it back to scram-sha-256.
- ***Un-guaranteed of correctness.*** The generated code and tests were not verified by the AI in my environment. I ran and checked the behavior myself: I tested all functional requirements 
including, database schemas, database table CRUD, CSS and responsive design, form validation, pytest, 

## Takeaways

Having the ability to be able to provide detailed prompts and well written supporting Software Requirement Specifications enabled me to leverage AI tooling that was useful for creating
a working full-stack application and for debugging errors on top of pytest. It was less reliable for the environment setup itself (starting the servers from the right folders, configuring 
the database, version conflicts), where I had to read the errors and verify or debug each step myself. I would also check generated placeholder content, such as images and CSS 
(for example, un-warrented code that is written which may conflict with cross-platform compatibility).
