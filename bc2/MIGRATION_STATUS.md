# BC2 migration checkpoint

Target: `bc2/index.html` on `integration/bc2-base-gameplay-visual-shell`.

## Boundaries
- Keep the existing BC2 visual shell, graphics, save namespace `bc2old:`, and Custom/production untouched.
- No new chests, room designs, shop migration or separate cash-register/audit journal.
- Keep existing purchased BC2 subscription benefits (24h, 80% offline).
- Do not merge to production until a browser regression test passes.

## Implemented code commits, 2026-12-16

| Commit | Gameplay changes |
|---|---|
| eb9d981 | Payroll accrual by game minute; legacy mid-day save initialization; paid amount tracking; settlement on dismissal; once-per-day fixed overhead and guard against duplicate shift closing. |
| a173d6a | Staff day-off requests, competition's job offers, condition-based quits and duplicate decision protection. |
| 7aef3fc | Lera's five visits, dialogue, coffee challenge, training and Devil Apple recipe, presented through the existing BC2 dialogue/card UI rather than new character art. |
| 3b338f5 | Main game's 14-second game minute, ordinary 6h/9h offline cap and activity decay; existing paid BC2 benefits retained. |
| 65f08de | Day/night/full shift windows, next-day scheduling, on-duty filtering, payroll integration, recovery during quiet hours and limited 45-second breaks. Original weekly rota retained. |
| a6a888f | Owner experience changes, removal of starting-capital perk with one-time refund, cafe-specific bonus lifecycle, loyalty patience bonus and automated purchase discount. |
| 9947930 | Loan validation, early repayment, restructuring safeguards and automatic repayment before closing summary. |

Existing source dialogue pools and event definitions shared by both versions were compared and need not be duplicated.

## Validation
- All inline JavaScript blocks parsed successfully after each edit.
- Isolated function checks: payroll (10), staff requests (4), Lera (8), offline (5), shift/break (10), perks (8), bank (9). These are targeted checks with stubbed dependencies, not full browser tests.
- Attempted local headless browser smoke test; Chromium wrapper exists but executable is absent. Full browser, Telegram/cloud save round-trip and live balance testing remain unverified.

## Still open
- Compare latest main HEAD (integration branch was two production commits behind at time of initial comparison).
- Remaining economy/progression differences: supplier and stock details, remaining balance parameters, upgrade costs/caps, season features and integrations. Do not copy shop, chest or room visual changes.
- Remaining guest/story differences and name consistency; preserve BC2-specific guest behavior.
- End-to-end regression on new and old BC2 saves; verify no recurring duplicate charges and no blocking event overlaps.
- Review before deploying BC2. No changes were made to production or Custom.

