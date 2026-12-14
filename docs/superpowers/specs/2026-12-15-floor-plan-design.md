# Live floor plan — design

**Why:** "Table Status" was a hand-set label disconnected from orders and bookings. Bookings never got tables.

**What it does**
- **Floor** (`/table-status`, now called "Floor plan"):
  - tables are drawn at their saved positions (0–100), shaped by seats: round ≤2, square ≤4, long 5+;
  - each table's state is worked out automatically (`lib/floor/floor.ts`, tested) and shown in colour plus words:
    - **Seated**: set by hand, or from an active dine-in order;
    - **Needs clearing**: set by hand, or for 2 h after the last dine-in order finishes, unless marked ready;
    - **Reserved soon**: a booking within 60 min;
    - **Free**.
- **Table panel:**
  - seat a walk-in (guests, optional name);
  - Guests left → Table ready (guests leaving completes the seated booking);
  - today's bookings, with Seat now and Move to…;
  - the active order;
  - QR code (copy link, download);
  - edit name, seats and whether it's in use.
- **Edit layout** (wider screens only):
  - drag tables, or move them with the arrow keys;
  - "Arrange in a grid";
  - add a table;
  - save.
- **Today's timeline:** tables × hours, with bookings as blocks, a "now" line, and a "No table yet" row.
- **Bookings get tables:** a new booking goes to the smallest active table that seats the party with no overlap (`pickTable`). None fits → "Needs a table today", with "Best free table" or a manual pick. Moving a booking refuses clashes and tables that are too small.
- **No-show rule:** a pending or confirmed booking 20 min past its start becomes NO_SHOW. It runs on the dashboard's live check and when the floor loads, using the dashboard's timezone offset (clamped to real offsets). It lives in services, not server actions, so the public can't trigger it.
- **Print sheet** (`/print/<id>/tables`): a QR card per active table, owner only.

**Data:** new booking status `SEATED`. Table seating reuses `TableStatus` (OCCUPIED, CLEANING, AVAILABLE; `updatedAt` = since when).

**Known limits:**
- Two bookings made at the same instant could both get the same table: the check and the save aren't atomic.
- The server has no restaurant timezone, so "today" and no-shows follow the dashboard's clock.
