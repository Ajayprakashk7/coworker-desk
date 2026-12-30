# Contributing

Fork the repository and make one focused change on a branch. Open a pull request describing the problem, the change and how you verified it. Include desktop and narrow screenshots for visual changes. Use fictional records throughout. Keep private exports, keys, logs and personal paths out of commits and issues.

## Where to start

- The office scene, keyboard focus and replay live in office.js. The other views and browser memory are in app.js.
- Add query patterns and byte-budget tests together in logic.js and logic.test.js.
- The input adapter lives in run.py. The HTTP allowlist and loopback service live in server.py. Keep records read-only and fail closed on malformed input.
- Useful starter tasks include localized state labels, more keyboard shortcuts and a documented adapter for a local task tracker. Discuss new dependencies, storage or network behavior first.

## Check a change

From the repository root with Python 3.10+ on macOS or Linux and Node 20+ run

    python3 -B -m unittest -v
    node --test logic.test.js
    node --check app.js
    node --check office.js
    node bench.js

Launch the example. Check a desk by keyboard, open the linked task, replay a handoff with motion on and off, search, save and reopen a routine, and clear local data. Stop the server with the floor visible and verify the stale warning after nine seconds. Restart and confirm recovery. Check a narrow viewport and the browser console. Do not claim live agent activity from recorded events.
