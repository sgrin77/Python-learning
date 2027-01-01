# Python Game Lab

A website where Lucas and Ethan learn Python by making small games. Python runs in the
browser with [Pyodide](https://pyodide.org), so there is nothing to install.

- 30 lessons in three levels: Python basics, real games (Pong, Snake, a platformer)
  and a simulated robot that senses walls and solves mazes
- Every lesson ends with a mission: code the child writes and the app checks
- A test after every 3 or 4 lessons. The next lessons stay locked until the score is
  above 90% (11 of 12)
- Ethan starts with a placement test; passing a section skips its lessons
- Points and ranks for missions and tests
- Separate logins: `lucas` and `ethan` open their own lessons, `parent` opens the
  dashboard
- Progress and code follow each child to any device
- A weekly email to the parent

## Hosting

The full app runs on Netlify (static pages, Functions and Blobs; see
`netlify.toml`). GitHub Pages can also serve the lessons, but without logins,
sync or email: progress then stays in that one browser.

### First-time setup

1. Set a `SETUP_CODE` environment variable on the Netlify site and deploy.
2. Open `/login.html`, enter the code, and choose the passwords. The code
   stops working after that.
3. For weekly emails, add your email address and a [Resend](https://resend.com)
   API key in the parent dashboard. Resend's free sender only delivers to the
   address you signed up with.

Forgot the parent password? Change `SETUP_CODE` in Netlify, redeploy, and open
`/login.html#setup` to choose new passwords. Progress is kept.

## How tracking works

- A day counts once the child runs code, finishes a mission or takes a test. The default goal is 3 days a week,
  set separately for each child.
- Weeks run Monday to Sunday.
- Coding time only counts while the page is open and being used.
- The weekly email goes out Mondays at 13:00 UTC and covers the week before.

## Development

```bash
npm install
npm test                             # progress rules and every question (needs python3)
SETUP_CODE=test npx netlify-cli dev  # the whole app, with local storage
```

```
index.html, parent.html, login.html   Pages
js/lessons*.js     Lesson content, one file per level
js/missions.js     The checked task for each lesson
js/units*.js       Test questions, one file per level
js/tests.js        Who takes which tests, locking, placement, points
js/grader.js       Checks code answers; also the robot simulator
js/quiz.js         Test and mission screens
js/runner.js       Runs Python, drawing and animation
js/tracker.js      Records and syncs progress
js/progress.js     Progress rules shared by browser and server
netlify/functions/ Login, progress API and weekly email
```

## Soccer Log

`soccer/` holds **Keeper & Striker Log**, an installable phone app for
tracking games, mistakes, and drills for a goalkeeper and striker. See
[soccer/README.md](soccer/README.md) for setup and iPhone install steps.

## Family game: Homebird

`homebird/` is a separate pass-around party game for 2 to 8 people on one
device. One player sees where a nest is hidden between two opposites and gives
a clue; everyone else drags a bird to where they think it is.

It is an installable web app with no build step. On an iPhone or iPad, open the
hosted `homebird/` address in Safari, tap Share, then **Add to Home Screen**.
It then opens full screen and works offline (after one visit online). To add
cards for everyone, edit `EASY` (younger
kids) or `CARDS` (whole family) at the top of the script in
`homebird/index.html`.

## Adding more lessons

1. Add the lesson to the right `js/lessons*.js` file. Set `showCanvas` if it draws,
   `keys` if it uses the keyboard, and `world` for a robot map.
2. Add its mission to `js/missions.js`, and a model answer to `test/solutions.js`.
3. Add its id to a test in `js/units*.js`, with a few questions about it.
4. Run `npm test`. It checks the questions against real Python and the model answers
   against the checker.

To change who takes the placement test or gets the harder questions, edit `PLANS` in
`js/tests.js`.

## Privacy

No analytics or ads. Progress, code, settings and hashed passwords are stored
in the site's private Netlify storage. The parent's email address goes to
Resend when an update is sent. Pyodide loads from `cdn.jsdelivr.net`.
