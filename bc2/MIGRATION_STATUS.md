# BC2 migration checkpoint

Target: `bc2/index.html` on `integration/bc2-base-gameplay-visual-shell`.

## Non-negotiable boundaries

- Keep BC2 layout, CSS, sprites, room art, and compact UX.
- Keep BC2 save isolation (`bc2old:` local-storage namespace and BC2 CloudStorage shim).
- Do not change the production `main` branch or the Custom/admin variant.
- Port gameplay/economy/story/dialogue data and logic in isolated, reviewable phases.
- Do not merge this branch into production until browser regression checks pass.

## Confirmed source differences

- Production `index.html` contains the newer economy/payroll implementation; BC2's `closeDay()` still uses flat shift pay and does not include the minute-based payroll/once-only overhead safeguards documented in `ECONOMY_AUDIT.md`.
- Production owner progression no longer offers the obsolete `capital` perk; it refunds previously spent points once and separates cafe-only perks from permanent owner progression.
- BC2 still has the older `capital` and `autoorder` perk definitions and the older permanent-perk rendering/activation path.
- BC2 contains additional UX and save-isolation wrappers that must be preserved while porting gameplay code.

## Ordered implementation phases

1. **Economy foundations:** payroll by worked minutes, one-time daily charges, close/reopen idempotency, accounting journal and offline settlement. Preserve BC2's storage isolation.
2. **Progression:** updated owner/cafe perks, franchise progression, upgrade caps/prices and save migrations.
3. **Gameplay content:** events, guest archetypes, regular guests, stories and dialogue/reply data.
4. **Supporting systems:** staff, stock, suppliers, delivery, inspections, achievements and seasonal content.
5. **Regression:** run relevant Node/browser tests against BC2, verify existing BC2 saves migrate safely, and confirm main/Custom remain untouched.

## Current checkpoint

Audit and source mapping completed. No gameplay code has been ported yet. The next code change must be a narrowly scoped economy migration, not a wholesale replacement of BC2's visual shell.
