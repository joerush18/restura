# Item options (sizes, spice, extras): design

**Why:** dishes had one fixed price, so customers couldn't order a size or add extras online.

**What it does**
- **Dashboard dish form, "Options" section:** groups such as Size (pick one, required), Spice (pick one, optional) and Extras (pick several, up to N).
  - Each choice has an added price and its own sold-out switch.
  - "Copy options from…" reuses another dish's groups. Copies are independent.
  - The dish photo is now optional (28 existing dishes had none and couldn't be edited).
- **Storefront:** a dish with options opens a panel with radios or checkboxes, an optional kitchen note (140 characters) and a live price.
  - Each combination of choices plus note is its own cart line; identical ones merge.
  - Carts saved before this change still load.
- **Server pricing** (`lib/menu/options.ts`, tested): recalculates option prices from the dish. It refuses:
  - missing required choices;
  - too many picks;
  - sold-out or unknown choices.
  
  The browser's prices are ignored.
- **Order lines** store a snapshot of the chosen options (name and price) plus the note, so later menu edits don't rewrite past orders.
- **Where choices appear:** kitchen tickets (highlighted), new-order alerts, the Orders detail view and the customer's tracker.
- **Security:** the menu create, edit, delete and save-options actions are now owner-only.

**Data:** `menues.options JSONB`, `orderItems.options JSONB`, `orderItems.note TEXT`. All are additive and nullable.

**Approaches considered:** per-dish groups with copy (chosen: simplest to build and use) versus shared option groups linked across dishes (edit once, everywhere; more screens and data). Shared groups could be added later.

**Known limits**
- A required group whose choices are all sold out makes the dish unorderable. The panel says "Choose your size." rather than "Sold out".
- Analytics count a dish's sales without splitting them by option.
