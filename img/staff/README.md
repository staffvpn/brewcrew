# Staff appearance sets

The active atlas is `crew-20261119-guest-walk.png`. Frame coordinates are in `staff-skin-art.js`.

- `barista_f`: woman, chestnut ponytail, cream shirt and sage apron.
- `noyabrina`: unique November seasonal employee; copper hair, plum apron and amber leaf pin.
- `cashier_m`: man, short dark hair, cream shirt and chocolate apron.
- `waiter_f`: woman, dark ponytail, charcoal vest and burgundy bow tie.
- `cashier_f`: redesigned woman, chestnut bob, black polo and chocolate apron.
- `washer_f`: redesigned woman, auburn ponytail, blue cap/overalls and yellow gloves.

NPC identity repair recognizes full Russian names, substitute prefixes and named legends/prizes. Ordinary mismatched names are replaced deterministically without changing staff IDs, levels, rank, money or abilities; known story characters keep their names and recover their defined gender. Female chefs use the existing female chef sprite and portrait instead of the male animation body. New guest names come from the displayed sprite gender, cached guests are normalized, and named regulars retain their canonical identities. Player names and review authors are not rewritten. Validate with `tests/character-names-browser.cjs`.
