# Coworker Desk

Find the last person to touch a task and prepare a focused handoff without sending your project history to a model. This local pixel-art office reads a small JSON feed. It runs with standard Python and a modern browser. No API keys, package installation or cloud account required.

![An interactive night office with six rooms and a selected coworker](preview.png)

## Try it in a minute

From a checkout on macOS or Linux with Python 3.10 or newer, run

    python3 -B run.py

Open [the local office](http://127.0.0.1:8773/). Press Ctrl+C to stop. The example uses fictional people and records. Use a trusted single-user computer and a dedicated port. The server is read-only, binds to IPv4 loopback and provides no authentication or multi-user isolation.

1. Select **Replay** to see a recorded handoff to Rory. Pause motion or use the desk finder, zoom and Fit. Tab and Enter work on desks. Reduced motion starts paused.
2. Choose **Open task** to check the chronology. **Brief** shows open work and events since you last marked them seen. Use **Events** to replay older observations. Only the latest matching transfer to a desk moves the envelope. Other records stay static.
3. Open a thread. Try "blocked", "who is Rory?", "activity", "reviews", "team" or "TASK-ONBOARDING". Save a repeated lookup in **Routines**. These are deterministic queries and local histories. No worker is contacted.
4. Choose **Draft handoff** from a desk or type a new outcome. Check the task, record count and byte limit. Save a draft or manually copy it for review. A draft never approves, sends or runs work.

The visible office checks records every three seconds. It rereads the bounded source on every poll, caches only successful normalization, and uses an exact digest of display-safe records for conditional requests. An unchanged poll returns fresh check metadata without retransmitting or redrawing the office snapshot. A failed read keeps the old view with a warning. Other panels are snapshots. Refresh before using them. Status records do not show who is online. Threads, saved lookups and seen markers use browser storage in this browser profile. Use one tab per dataset. Clear them under **Threads → Clear local data**. Storage is unencrypted. Avoid sensitive content and reuse of the same browser origin for unrelated services.

## Connect your data

Use [example.json](example.json) as a template. Keep your actual data outside the checkout.

    DESK_DATA=/absolute/path/to/your-copy.json python3 -B run.py --port 8774

The loader accepts up to 2 MB. Write updates atomically. Include all three arrays.

| Array | Required values |
| --- | --- |
| employees | Unique id, name, position, manager. Optional room of up to 14 characters. Each room seats six before overflow. |
| tasks | Unique task ID in the task field, state, boolean open, next step in next. Supply the current state, including open review obligations. |
| events | Unique id, task_id, role_id, timezone-aware ISO timestamp in utc, kind and state. Oldest first. |

IDs use uppercase letters, numbers and single hyphens between groups. Events must link to known people and tasks. Maximum 500 people, 1,000 tasks and 5,000 events. Use consistent identifiers across updates. Only include display-safe content. Unknown fields are dropped by the server. Invalid inputs give an unavailable view. Treat all exported text as untrusted data and review it before sharing.

## Use less model context

A lookup consumes zero model tokens. The draft includes a proposed coworker, outcome, optional task state and next step, plus up to six recent events within a UTF-8 byte budget. It skips chat history and other tasks. Read the full timeline for consequential decisions.

With Node.js 20+ you can use the same logic from a shell. Only feed trusted, normalized snapshots to these commands.

    node desk.js brief < example.json
    node desk.js draft TEST-01 TASK-ONBOARDING "Check the mobile flow" 750 < example.json
    node bench.js

The benchmark compares a compact JSON record of one task, person, outcome and all its events with a draft. It reports bytes and median microseconds per in-memory operation over ten batches of 1,000 after warm-up. It excludes file access, rendering and model time. Byte reductions vary and cannot establish model-specific token, cost or human time savings.

## Help improve it

See [Contributing](CONTRIBUTING.md) for tests and first contributions. The code and original office art are available under the [MIT license](LICENSE). The workspace approach takes inspiration from [OpenBot](https://github.com/CopilotKit/OpenBot). Coworker Desk runs independently with no OpenBot runtime or hosted services.
