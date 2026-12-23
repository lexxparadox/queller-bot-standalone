# Queller Bot v1.24

Warriors of Middle-earth Faction flowchart integration. Queller v3.2 page 13 is now represented as a dedicated Faction decision engine covering Play Faction Event, Draw Faction Event, Recruit Faction, Corsair siege movement, faction-card discard priority, and General Rule 25 Wild Faction fallback. A Warriors state screen records faction in-play/eligibility state, Black Sails/Corsair conditions, and faction-card counts needed for the published priority rules. Faction Event hand entries can now record a faction picture and broad Queller role (attack target, move mobile army, muster, other). The app only treats a rolled Faction die as usable when its actual face supports the recommended faction action.

# Queller Bot v1.23

Stage 5 movement execution is now transactional with the board state. A confirmed Shadow army move consumes one Army-move use from an appropriate die and updates the army region (plus attached character locations) immediately. An Army die can carry two army moves: after the first move the die remains available with one move left and Queller re-evaluates from the updated board; after the second move, or when the user ends the Army action, the die is spent and normal turn routing resumes. Manual Shadow map movement during the Shadow action phase uses the same transaction.

# Queller Bot v1.16

Stage 5B adds direct Queller v3.2 Army, Character, Muster and Event die-flowchart evaluators. The Shadow action screen now previews each flowchart, identifies a provable next die/action when the tracked board state is sufficient, and explicitly marks untracked card-hand branches as needing data. Expansion rules remain subordinate to Queller flowchart selection.

# Queller Bot v1.15


## v1.12 — Extended Queller: automatic Lesser Minion die choice

- When Balrog and Gothmog Lesser Minion dice both roll non-Eye results, Extended Queller automatically chooses by the user-approved priority: **Use Balrog > Muster > Army > Character > Card Draw**.
- If either Lesser Minion die rolls Eye, the published Lords rule forcing an Eye still takes precedence.
- If both Lesser Minion dice roll Eye, Extended Queller chooses **Gothmog before Balrog**.
- The Action Roll explains the automatic selection and labels it Extended Queller.
- These preferences are user-defined bot strategy, not published Lords or Queller v3.2 rules.

## v1.11 — Lords of Middle-earth: Lesser Minion dice foundation

- Added legal deployment checks for The Black Serpent, The Shadow of Mirkwood, and Uglúk.
- Black Serpent requires Gondor At War and a recorded Southrons & Easterlings Shadow army.
- Shadow of Mirkwood requires Elves, Dwarves, or North At War and a recorded Sauron Shadow army.
- Uglúk requires Rohan At War and a recorded Isengard Shadow army.
- Deployment requires an unused Muster-capable Standard result or a non-Eye Shadow Ruler result.
- Extended Queller gives Uglúk priority when he can be placed with an Isengard army adjacent to the *revealed* Fellowship, so hidden Fellowship information is never used.
- Otherwise, eligible placements are ranked by the existing Queller military target evaluation (target priority, distance, then army value).
- Recommendations are advisory; full action-die integration and Dark Chieftain combat-special-ability decisions remain future milestones.


- Lords can now be enabled during setup.
- Added separate Balrog and Gothmog Lesser Minion dice in the Expansion Dice panel.
- Dice enter the Action Roll on the turn after the corresponding Lesser Minion is marked in play.
- Balrog faces: Character+Remove, Use Balrog x2, Muster, Card Draw, Eye+Remove.
- Gothmog faces: Army+Remove, Army, Muster x2, Card Draw, Eye+Remove.
- If both dice are rolled, only one may be used that turn. Eye results take mandatory precedence.
- When the rules require a choice between two valid Lesser Minion results, the app requires an explicit choice and does not invent an Extended Queller ranking yet.
- Existing Kings Ruler-discard logic cannot discard Lesser Minion dice.

Standalone, mobile-friendly Queller Bot assistant for War of the Ring Second Edition.

## Ruleset scope

- Base Game: published Queller v3.2.
- Warriors of Middle-earth: published Queller v3.2 support.
- Kings of Middle-earth: **Extended Queller foundation enabled in v1.10**.
- Lords of Middle-earth: **Extended Queller Lesser Minion dice foundation enabled in v1.11**.

Published Queller logic is kept distinct from new expansion decisions. When the expansion rules define legality but not bot preference, the application labels the decision as **Extended Queller** rather than attributing it to Queller v3.2.

## v1.10 - Extended Queller: Kings target selection

Kings can now be selected during game setup.

The application adds a dedicated Kings state screen with:

- Five starting Sovereigns:
  - Brand - Dale / North
  - Dain - Erebor / Dwarves
  - Denethor - Minas Tirith / Gondor
  - Theoden - Edoras / Rohan
  - Thranduil - Woodland Realm / Elves
- Sovereign status tracking: Unawakened, Awakened, Corrupted, Eliminated.
- Recorded corruption level and corruption-tile count.
- Three Dark Chieftains:
  - The Black Serpent - Southrons & Easterlings
  - The Shadow of Mirkwood - Sauron
  - Ugluk - Isengard
- Dark Chieftain in-play status and board location.
- Free Peoples and Shadow Ruler-die pool state.
- Save migration from earlier versions.

### Sovereign corruption legality

The current foundation checks the rules needed to offer a normal Sovereign-corruption decision:

- Kings is enabled.
- It is Shadow action resolution.
- The Free Peoples has at least one unused Action die.
- More than one rolled Eye is recorded in the Hunt Box.
- At least one Sovereign is still Unawakened/Uncorrupted and has not already been targeted this turn.

The current app uses rolled Eye results transferred to the Hunt Box for this check; other expansion Eye sources will be added when Lords is implemented.

### User-defined Extended Queller rule #1

When a legal Sovereign-corruption opportunity is evaluated, roll 1d6:

- 1-3: do not attempt corruption; continue with the normal Queller action.
- 4-6: use an Eye to attempt Sovereign corruption.

The roll is logged and displayed to the user.

### Deliberately unresolved

After a 4-6 result, Extended Queller uses the user-defined lore-weighted Sovereign target roll documented below. The app records both the corruption decision roll and target-selection roll, including any wraparound caused by ineligible Sovereigns.

## Existing Queller engine

Implemented milestones remain intact:

1. Army-value calculation with transparent breakdowns.
2. Army classification: garrison, aggressive/passive, stacking, exposed, mobile and threat where state is sufficient.
3. Target selection using the documented Queller priority order.
4. Stage 4A route evaluation.
5. Stage 4B threat-aware movement and splitting.
6. Board State Feedback and full-map movement vectors.

## Architecture

Framework-free and local:

- `index.html` - application shell
- `app.css` - responsive/mobile presentation
- `js/app.js` - state, rendering and interaction
- `js/queller-engine.js` - pure Queller calculations and decision helpers
- `tests/queller-engine.test.js` - independent engine regression tests
- `board-map.jpg` - board image

No backend, database, build system or internet connection is required after download.

## Testing performed for v1.10

- JavaScript syntax validation with Node.js - PASS
- Army-value regression tests - PASS
- Stage 2 classification tests - PASS
- Stage 3 target-selection tests - PASS
- Stage 4A route tests - PASS
- Stage 4B threat-aware movement tests - PASS
- Extended Queller Kings corruption-choice tests - PASS
  - rolls 1-3 decline corruption
  - rolls 4-6 use an Eye
- ZIP integrity validation - performed after packaging
- Browser interaction testing - NOT VERIFIED in this environment

## Source hierarchy

1. War of the Ring rules determine what is legally possible.
2. Published Queller v3.2 determines supported Queller choices.
3. Examples of Play help interpret published Queller.
4. User-approved Extended Queller priorities determine unsupported-expansion strategy.
5. Existing application structure determines implementation details.

### Extended Queller · Kings rule #2 — Sovereign target selection
After rule #1 chooses to attempt corruption, roll 1d6: 1-2 Theoden, 3 Denethor, 4 Brand, 5 Dain, 6 Thranduil. If that Sovereign is ineligible, advance through the die faces and wrap 6 -> 1 until an eligible Sovereign is found. This lore-weighted priority is a user-defined Extended Queller rule, not published Queller v3.2.


## v1.10 — Kings Ruler-die discard
- Shadow Ruler die is automatically included in Action Roll capacity when Kings is enabled and the die is in the pool.
- Extended Queller recommends and applies the approved discard ranking after the Action Roll.
- Standard Eye results are never discard candidates. A Ruler Eye is discarded by default under the approved baseline.
- The discard is logged and shown before roll confirmation.
- Character / Muster was not explicitly ranked by the project owner; v1.10 conservatively preserves this dual-use result just above Army / Muster pending a specific ruling.


## v1.10 — expansion dice UI
- Standard Shadow Action dice remain in the normal roll area.
- An Expansion Dice panel appears only when Warriors, Kings, or a future supported expansion is enabled.
- Warriors: the Shadow Faction die is tracked separately, with its six faction-specific result categories; the user marks when it is in the pool because faction in-play state is not yet fully automated.
- Kings: the Shadow Ruler die appears automatically when the existing Kings state says it is in the pool, and retains the Extended Queller post-roll discard logic.
- Base-only games show no Expansion Dice panel.
- Lords remains disabled/planned and is not presented as implemented.


## v1.13 Lords character-state milestone

- Added a dedicated Lords state screen.
- Balrog entry uses a Muster result, places him in Moria inactive, advances Elves and Dwarves one political step, and reminds the player of the optional Moria recruit when legal.
- Gothmog entry checks Sauron At War, unconquered Minas Morgul, and absence of the Witch-king, the Black Captain.
- Balrog and Gothmog Lesser Minion dice enter the pool on the following turn.
- Use Balrog activates an inactive Balrog.
- Lesser Minion die removal conditions are tracked during recovery.
- Strategic timing for when Extended Queller should choose to muster Balrog/Gothmog is deliberately not invented yet.


## v1.15 - Extended Queller Lords muster priority

- Added automatic Lords muster recommendation during Shadow action resolution.
- User-approved Extended Queller rule: if Balrog or Gothmog is legally musterable and a usable Muster result exists, muster a Lesser Minion before other Muster uses.
- Tie-break: Balrog first, then Gothmog.
- The recommendation explains whether a character is legal, awaiting a die, or is the current priority action.


## v1.15 — Stage 5A Action-die selection framework
Added the verified Queller v3.2 die-selection orchestration: General Rule 22 flowchart matching, Rule 24 Muster/Army fallback and Messenger fallback, plus explicit no-universal-order messaging. Threat-response entry points are exposed conservatively without inventing missing branch conditions.


## v1.19 - Stage 5C Strategy-aware die selection

- Connects the Event/card-hand evaluator to the overall Queller Phase 5 die-selection path.
- Implements strategy-aware Phase 5 ordering for Military and Corruption using the v3.2 flowcharts.
- Threat/exposed conditions are evaluated before ordinary die selection.
- Uses the recorded Shadow hand for Fellowship-revealed character-card and playable-card branches.
- Keeps expansion priorities subordinate to the applicable Queller flowchart.
- Does not invent a global die ranking; unresolved conditions remain explicit.

## v1.17 - Shadow card-hand tracking

Added a dedicated Shadow Hand tracker for Queller Event-flow decisions.

The tracker records only the information required by the v3.2 Event flowchart: card type, initiative, preferred/playable status, whether the card uses the "Fellowship revealed" term, whether it adds a Hunt tile, and the current full-hand limit. Event recommendations now use the recorded hand state rather than a generic card heuristic. Faction Event cards are counted separately where the flowchart requires it.

This remains manual: the application does not invent card effects or claim a card is playable unless the user records it as such.


## v1.19 Free Peoples action safety fix
- Free Peoples action recording now validates before any state mutation.
- Invalid submissions use inline validation and deduct no dice.
- Added explicit Cancel, Escape and backdrop dismissal paths.
- Save is disabled immediately on a valid commit to prevent double submission.
- Army movement and die deduction commit together only after validation succeeds.


## v1.21 Free Peoples → Shadow transition fix

- Fixed a Stage 5 render crash after saving a Free Peoples action.
- The strategy-aware selector now passes the actual `available` dice array to `selectNextActionDie`.
- This prevents the old Free Peoples modal from remaining frozen after the action had already been committed.
- Re-ran the full engine regression suite and JavaScript syntax checks.


## v1.21
- Fixed mobile Free Peoples action modal taps being intercepted by the fixed bottom navigation.
- Raised modal stacking context above mobile navigation.
- Made Cancel / Save action bar sticky inside the modal scroll area.

## v1.22 comparison fix
- Restores the v1.10-style transactional Free Peoples action transition: validate, commit state, close modal, route phase, save, then render.
- Removes the submit-button disable step that obscured post-save failures.
- Adds a fail-safe boundary around Stage 5 recommendation rendering so recommendation errors cannot freeze the action-capture workflow.
- Keeps all Kings/Lords/Warriors expansion dice and Stage 5 logic from later versions.

## v1.25 — State Ownership Cleanup

This milestone reduces manual bookkeeping before further action-state automation.

- Expansion state screens are now **status-first** rather than form-first.
- Manual repair controls for Kings, Lords and Warriors are moved under **Edit exceptional state**.
- The **Shadow Faction die pool** is derived automatically from Shadow factions already in play and their entry turn; the old manual pool checkbox has been removed.
- Kings Ruler-die pool state remains derived from Sovereign / Dark Chieftain state.
- Lords Lesser Minion die availability remains derived from Balrog / Gothmog state, entry turn and removal state.
- More > State Ownership documents four categories used going forward: **PLAYER**, **ACTION**, **DERIVED**, and **SYSTEM**.
- Existing save migration and exception-repair controls are preserved so imported or externally changed games can still be reconciled.

Validation for this milestone includes JavaScript syntax checks, the full existing regression suite, a new state-ownership cleanup test, and ZIP integrity. Browser interaction testing is not claimed.

## v1.26 — Shadow army arrival and merging
Confirmed Shadow Army movement into a single friendly army automatically combines unit counts, nations and attached characters, retaining the destination army ID. Only Regulars and Elites count toward the ten-unit field limit. Over-limit arrivals are blocked rather than automatically choosing casualties or excess removals. Enemy-occupied destinations and recorded sieges are blocked pending attack/siege transactions. Both original and resulting army IDs are excluded from the remaining movement on the same die; older partial actions without identity must be ended. This conservative policy also blocks merging into an army already involved in that action. Free Peoples/manual repair flows and full siege, overflow and battle handling are not implemented here. Threat simulation still uses separate army records. No browser test performed.

## v1.27 — Shadow Muster transactions

Open **Resolve Muster** in the Muster flowchart or on a matching die. The recommendation is editable before confirmation; this lets the physical board remain authoritative. Opening, closing, switching action type or cancelling does not consume a die. A successful confirmation atomically replaces the game state, records the exact die ID and action in the Shadow action history, and routes back to the correct turn phase. The last Muster result and board shortcut remain visible in the Turn view.

- Normal recruitment: one Elite or up to two Regular/Nazgûl in separate settlements; merge into one existing friendly record or create a new record. Nazgûl are only recruited at Sauron strongholds and do not count toward the ten Army unit limit. Reject wrong results, enemy forces/control, sieges, nations below At War, incompatible figure combinations, multiple unresolved army records and exhausted reserves. Over-limit Army unit recruitment is blocked instead of silently removing figures.
- Political advance: Isengard, then Sauron, then Southrons & Easterlings (eligible Warriors faction branch is referred to manual resolution after Isengard). Confirming moves the selected nation one box.
- Reinforcements are derived from base-game figure totals minus recorded units. Mixed/missing nationalities produce a conservative range rather than fabricated per-nation counts; always confirm physical availability. Reserves increase automatically when a tracked Shadow casualty is removed from the board.
- Voice of Saruman: use the three-Regular option when all three settlements and figures are legal; upgrade two Isengard Regulars in Orthanc if eligible. Rule 27 falls back to ordinary mustering when the full ability is unavailable. Mixed Orthanc composition requires physical confirmation.
- Base minion entry supports Saruman, Witch-king Black Captain and Mouth of Sauron base version, updating the character and extra die status. Confirm timing (FP Will of the West) and character version manually because FP faces and alternative minion identities are not comprehensively tracked.
- Lords: eligible Balrog and Gothmog entry through a transaction, with optional Balrog regular/elite and political advances; special dice join next turn. Existing conservative Witch-king flag blocks Gothmog because alternate Witch-king versions are not distinguished. Kings: existing recommended Dark Chieftain placement can be confirmed using a Standard Muster-capable or non-Eye Ruler die; Ruler pool status is derived next turn.
- Wild Faction is a fallback only when a matching die is unavailable; Lesser Minion Muster results are accepted when not discarded. Finish any partial Army movement before starting Muster. A plain Army result cannot substitute for a Muster result, or vice versa.
- Decision support uses the published threatened-stronghold priority, expansion rulings, base minion priority, mobilisation, recorded playable Muster cards and legal settlement/army ranking, with the Rule 26 type rotation. This is deliberately **not complete Queller Muster AI**: exact exposed-target creation, full would-become-mobile/siege placement ranking, hidden Fellowship progress, faction figure effects, special minion abilities/alternate versions, card effects and FP Muster effects are still manual/contextual. Full siege/overflow resolution and national composition within mixed armies remain future tasks. Where tie or contextual information is incomplete, the draft is a suggestion to verify, not a guarantee of the optimal Queller action.
- Manual card/other resolution records a note and removes a selected playable Muster card, if specified; it does not infer the card's map effects. Reconcile those first with the board/state controls.

Rule references: supplied Queller v3.2 pp. 2–3, 11; supplied base game tables p. 3 and character table; supplied Lords expansion rulebook and tables (Balrog/Gothmog). Cross-check: Second Edition rulebook pp. 7, 26, 34; https://rules.dized.com/game/QyWMz3nySiqXu-1OHZ9PIg/r6O3eOv9RdmwP2KUVVEP_g/recruiting-troops .

Validation: `node --check` on all three scripts; run `for f in tests/*.test.js; do node "$f" || exit 1; done`. The new engine suite verifies transaction purity, figure caps, reserve ranges, same-region/stacking/occupation restrictions, political advances, Voice, base and expansion entries, and correct dice. The new app integration test executes production render/bind and handler functions against a minimal DOM fixture with all expansions enabled, checking cancellation, missing confirmation, stale clicks, saved state, recruitment and phase routing. Browser visual/real-pointer testing is not claimed.

## v1.28 — mobile Muster confirmation

The physical-state confirmation checkbox is replaced by a two-step in-app Yes/No prompt. Tap **Apply & spend die** to review the selected action and confirm board state, legality and required figures. **No** restores the form without changing any selection or spending a die; **Yes** validates and applies the transaction exactly once. Closing the prompt also spends no die. Base-game minion timing and character-version confirmation are included in the Yes/No question instead of a separate checkbox. All recruitment, political and expansion rules are unchanged from v1.27.

## v1.29 — legal Free Peoples passes and illustrated touch switches

- A Free Peoples pass is now enabled only when Free Peoples have strictly fewer usable, unused Action dice than the Shadow. The action screen and capture prompt show both counts and the current eligibility. The actual transaction checks the same rule again; a rejected pass spends nothing, records nothing and does not change phase. A legal pass hands the turn to Shadow without deducting a die.
- Count retained standard, Faction, Ruler and chosen non-Eye Lesser Minion results; don't count spent, discarded, unselected special dice, Hunt/Eye results or action tokens. The initial Free Peoples count is explicitly the usable total after expansion discards and Eye results. The app does not separately roll the Free Peoples expansion dice.
- When there are no usable Shadow dice, an Eye-only remainder does not force a bogus Shadow action. Existing Hunt transfer still occurs at first Shadow handoff.
- Replaced every visible checkbox with the same accessible illustrated switch: gold/on and brown/off, explicit ON/OFF, large full-row touch target, keyboard focus, and disabled styling. Native checkbox semantics are retained under the visual switch to reuse the original checked state and existing event bindings. All 22 original raster pictograms are bundled locally; no internet is required to see the icons.
- Coverage includes expansion selection, Hunt conditions, card hand flags, Warriors conditions and eligibility, all battle checklist items, Fellowship revelation, and army character attachment. No change to underlying selection semantics or the Muster Yes/No prompt.
- Rule references: supplied Base Game Tables, action resolution; supplied Lords of Middle-earth rulebook pp. 7, 30 (special dice and Action Tokens); Warriors of Middle-earth rulebook p. 8 (Faction dice count for passing); Kings of Middle-earth rulebook p. 6 (Ruler die discard and Hunt Eyes).

## v1.30 — Map-first Free Peoples actions

- Replaces the old all-purpose dropdown form with eight illustrated, large touch-friendly action tiles (Army, Muster, Character, Event, Fellowship, Political, Pass, Other). Ordinary actions cost one die; legal Pass and an explicitly selected zero-cost special effect cost none. Pass eligibility remains enforced at confirmation. The 1.29 toggle style and Shadow Muster Yes/No remain intact.
- Army: choose a preloaded/current blue army counter on the map or use the region list. Selection zooms to the adjacent regions. Gold arrows and large, labelled destination buttons reflect the recorded adjacency and supported movement constraints. Choose the destination, queue it, optionally queue a second distinct army movement on the same Army die. Character > Led army supports a single movement with a recorded leader or attached companion. Choose the corresponding physical die; the app tracks the usable FP dice count rather than rolled faces.
- Whole-army movement carries the recorded figures and attached characters without re-entering them; friendly arrival merges unit counts, nationalities and attached characters automatically. Split army offers plus/minus controls for the figures moving and separate character buttons; the remainder stays behind. Undo removes the selected staged move and any later staged move. Mixed-nationality splits are intentionally manual because exact figure nationality is not tracked within a mixed army. Movement into a merged or previously moved army on this die is conservatively blocked, as in the existing Shadow implementation.
- A private, deterministic replay validates adjacency, source identity, moving counts, the ten Army unit limit, enemy occupation, known enemy settlement control, recorded sieges, friendly record ambiguity, and the led army requirement; then produces a preview. The physical board is authoritative for full national/political restrictions and effects not yet represented. Confirm Yes applies the entire draft, updates attached-character locations/IDs, records all movements, deducts one die, and routes to Queller. No, Close, Escape and Cancel never commit the staged moves or spend a die. Threat, target and movement recommendations use the updated army state through the existing engine.
- Political: select the Free Peoples nation to advance one box, with an at-war limit. Confirm the actual track condition and legality. Other actions show only relevant controls with links to update the board, characters/Fellowship or state. Manual edits are saved independently; return to Turn > Continue Free Peoples action to complete the action without reselecting its type. Manual army action covers battles, siege/conquest and exceptional movement. Manual changes are not rolled back when the action prompt is cancelled, and unfinished drafts are not persisted across reloads. No general battle/event/recruitment automation is claimed.
- Uses the existing board asset and the v1.29 pictograms plus two original recruitment and pass icons. No new internet dependency. All 20 automated test suites pass, including pure preview and production-render/handler tests for two moves, split, merge, adjacency, enemy and siege restrictions, stacking, leader requirement, character attachment, stale confirmation, cancel, No/Yes, pass, political advance, and manual resume. JavaScript syntax and ZIP integrity checked. A real browser/mobile touch test was unavailable (installed Chromium launcher has no browser executable).

## v1.31 — Pulsating destinations and universal choice cards

- Free Peoples map destinations now use the same animated gold target ring and `locatorPulse` animation as the Shadow recommendation locator. The visible ring is larger and sits inside a 48–54 px touch surface; the chosen destination is filled gold with a check mark. Unavailable destinations remain crossed out and non-interactive. A static locator is shown when reduced motion is requested.
- Replaced every current single-choice dropdown with a responsive choice-card grid. The active choice is gold, inactive choices brown, illegal choices visibly disabled. Illustrations are reused for action choices where useful, while region names and detailed placement labels remain readable text. Large option lists (>9) have a search field, scrollable grid, and selected choice pinned first; the selected choice remains visible when filtering.
- The original native select is hidden from the visual/accessibility interface only after its card grid is constructed. Its value and actual change event remain the sole inputs to the existing engine/action handlers, so no rule logic or action-die accounting is duplicated. Dynamic dependent choices, especially the second Muster placement, inherit all option-level and select-level disabled restrictions. The entire application render pipeline applies this consistently, including dynamic expansion and exceptional-state dialogs.
- Existing v1.29 illustrated toggles, v1.28 Yes/No Muster and v1.30 transactional movement flows are unchanged. No game rule changes in this release.
- Validation: all 21 automated test suites pass, including the exact production choice bridge exercised with a DOM-contract fixture for label preservation, valid/disabled/stale choices, a single real change dispatch, dependent selection reset, search, selected state, and the shared pulse CSS. Existing full engine and app integration suites also pass. ZIP integrity and JavaScript syntax checked. No real mobile or live browser rendering test was available.

## v1.32 — Balanced Shadow rolled-die selector

- Gives the standard seven-face Shadow roll input a dedicated set of equally sized dice-choice cards, with the die symbol centred above the label. Combined results wrap at word boundaries, rather than breaking letters to fit beside two symbols; the selection tick sits neatly in the top-right corner.
- The grid is four equal cards then three centred cards on wider available panels. On small screens it uses two equally sized cards per row with the final Eye centred. Container sizing follows the actual panel width (with a viewport media fallback for older browsers). Gold/brown styling and all underlying values and selection handlers are preserved.
- Other action choice cards, including Resolve Muster, are unchanged. No changes to game logic, dice counting or state tracking. All 21 automated test suites pass, including the production choice bridge's separate die/ordinary grid classes, seven face labels and combined-die selection. ZIP integrity and script syntax verified. No live mobile/browser rendering test is claimed.

## v1.33 — Shadow card manager (catalogue foundation)

New games can use virtual Shadow decks or enter physical draws by deck, printed number and expansion. Virtual decks shuffle once at setup, automatically draw one card per enabled deck on Turn 1 and each later turn, and persist the exact remaining order, hand, table cards and discarded identifiers. Cards in the discard pile are not recycled. Save/export/import retains the deck state. Existing v1.32 saves keep their legacy manually recorded hand rather than being silently reshuffled.

- Base virtual decks: 24 Character + 24 Strategy. Card identifiers and titles are included, with available action-symbol and combat-initiative metadata. Unverified values remain unknown. No card scans, artwork or card-rule text are bundled.
- Expansion replacements are included according to the Kings rulebook p.19, Lords p.3 and Warriors setup p.3. **Expansion virtual decks need the remaining printed IDs/titles before they can be initialized**: Lords adds 4 Character + 2 Strategy; Kings adds 4 ordinary Event cards; Warriors has a separate 20-card Shadow Faction Event deck. The additional-card manifest is entered once at setup (or select physical mode); the app will not silently omit cards or fabricate their numbers. Promo cards are not included.
- Faction Event cards have their own four-card hand; the ordinary Event hand limit is six. Pending draws and excess-hand discards block subsequent turn processing. When metadata is incomplete, a discard suggestion is explicitly provisional and the player confirms which card leaves the hand.
- A card's deck (Character, Strategy, Faction) is distinct from its printed action symbol. Ordinary preferred status follows the current Queller strategy. Check current playability against the physical board; the bot does not assume every held card is playable. Playability is reset as actions change board state. Card effect and combat resolution remain manual; mark whether a played card stays on the table or is discarded.
- The dedicated card-action prompt resolves supported Event, Card Draw and matching action symbols, subject to die availability and current hand state; cancellation does not spend the die. Effects granting extra draws can be recorded separately. Physical mode records the selected printed ID before spending a draw die. No automatic effects, special effect-specific deck manipulation, or combat selection is implemented yet.
- Reference: Queller Bot v3.2 pp.2–3, 12–13; base rulebook Event Cards section; Lords of Middle-earth rulebook p.3; Warriors of Middle-earth rulebook setup and Faction Event cards sections; Kings of Middle-earth rulebook p.19. Base factual card metadata cross-checked against the community War of the Ring Almanac (card index and combat listings). Conflicting symbol/initiative data is left unknown.

Tests: run `for f in tests/*.test.js; do node "$f" || exit; done`. Includes deterministic deck lifecycle, duplicate prevention, expansion replacement and completeness checks, distinct hand limits, physical-ID recording, and production-handler tests for turn draws, cancellation, repeated confirmation and persistence. Optional real-browser smoke: install Playwright and Chromium, then run `node tests/optional-card-deck-browser-smoke.js` (set CHROMIUM_PATH if needed). The browser executable was unavailable in the build environment.

## v1.34 — Complete standard Shadow catalogue and Faction deck renewal

- The additional printed identifiers, titles and decision metadata are included automatically. Enable any combination of the three expansions without entering a manifest. Full combined setup: 30 Character, 28 Strategy and 20 Faction Event cards (78). All expansion replacements are applied by exact deck/expansion/printed number. Multiple copies of a Faction card have their own independent identifiers. No card scans, illustrations, full card text, promos, reusable Call to Battle cards or special cards outside the normal decks are included.
- New virtual games automatically shuffle and draw from every enabled deck, including Faction. When the Faction deck runs out, shuffle its Faction discard pile back into it; do not include Event discards, cards held in hand or cards on the table. If no Faction discards exist, the deck remains unavailable until a Faction discard becomes available. Physical mode prompts for confirmation that the Faction discard pile has been shuffled; it does not pretend to shuffle actual cards. Ordinary Character/Strategy discards never recycle.
- Card entry uses existing mobile choice cards. Printed action symbols are separately stored from deck membership; strategy determines preference. Faction cards have no Combat half. Combat names and fixed or conditional initiatives are displayed. Conditional Mûmakil initiative is shown as 3–5 rather than assigned a guessed value. Where source metadata conflicts, Cruel as Death = 3 follows the supplied Anniversary base reference and card-specific Almanac index; Palantír of Barad-dûr follows its detailed Almanac entries (initiative 3, His Power Waxes), not the conflicting summary. Unverified expansion discard flags remain unknown; discard advice is provisional in those cases. Full effect conditions and their on-board resolution still require player confirmation.
- In managed games, faction card counts and Black Sails status come from the tracked hand/table. Existing virtual saves keep their exact card IDs, zone membership and remaining deck order; known metadata is updated and exhausted Faction decks are renewed where needed. Existing physical saves gain any missing standard identifiers. Custom legacy deck IDs remain intact and a warning recommends a new game for the complete standard catalogue. Never silently replace an established virtual deck.
- Source references: supplied WotR Card Text Reference Base Game (Anniversary, 2025-01-11); supplied War of the Ring Almanac — Expansions v77 pp. 33, 64–79, 89–96; publisher's expansion setup and Faction Event rules. User still handles battles and card effects. This release is the card catalogue and deck-lifecycle milestone, not automated combat or full card-effect AI.
- Validation: all eight expansion combinations, unique IDs/copies, exact replacement counts, symbol preferences, separate hand limits, virtual/physical recycle, ordinary discard isolation, held/table card exclusion, migration and save preservation. Run `for f in tests/*.test.js; do node "$f" || exit; done`. JavaScript syntax, production render/handler fixtures and ZIP integrity checked; no real-browser/mobile test claimed (Chromium executable unavailable).

## v1.35 — Queller combat-card selection

Open **Combat card selection** from either player’s action panel (also available before advancing from Turn complete). Use a managed virtual or physical Shadow hand. The battle assistant is independent of action-die spending: record the initiating attack/action by the usual workflow. It does not handle or change army positions, combat dice, siege extensions, casualties, rearguard, victory/retreat execution, or special character abilities.

- Choose the physical battle situation: field attack, offensive siege, sortie, defending in the field, defending a stronghold region before siege, or defending under siege. Answer the relevant pre-combat retreat condition if asked; the player handles the physical retreat. Field defense after the first round produces the published retreat recommendation. Choose/commit the Free Peoples card or explicitly choose no card before the assistant evaluates Queller’s cards.
- Queller v3.2 Battle flowchart (p.14) priority groups: defense uses a playable Strategy cancellation of the opposing card, then playable Character cards (conservative interpretation of the chart; other Strategy cards are not used in that branch); sortie uses Character cards; the Witch-king’s first attacking round uses Strategy, then Durin’s Bane, then Character; other card-using attacks use Durin’s Bane, Call to Battle, Strategy, then Character. If not laying siege, holding no more than four ordinary Event cards and no playable Call to Battle, the bot conserves its cards. Faction Events never count as ordinary cards or Combat cards.
- Within applicable groups, preserve Event cards referring to the Fellowship being revealed, then preserve cards that place a tile or directly add corruption, then prefer lower initiative. Use first printed initiative for multi-phase Mûmakil (3 and 5), display both. Card-specific expansion metadata is not guessed: ask only when unresolved flags could affect a choice. Priorities apply to the printed **deck** (Character vs Strategy), not the symbol. Tie choices are uniformly selected once and saved for the round, including reload/recheck of the same set. General Rule 16 is interpreted as giving the legal base-game Balrog of Moria table-to-combat ability first opportunity when continuing combat, even when the ordinary attack hand-size gate would conserve the hand; it does not override retreat or player-confirmed legality.
- Confirm the combat half’s usefulness and all physical prerequisites. Brief factual condition hints are included; they are not full rules text. The same combat effect in the same round shares a legality answer; unknown/dynamic conditions, alternate minion versions, faction range, expansion interactions and Dark Chieftain/other ability substitutions remain player judgments. In accordance with General Rule 10, player must stop supporting sacrifices before making Shadow passive. No automatic casualties or retreat execution.
- Warriors: the six separate reusable Shadow Call to Battle cards are considered, with faction eligibility confirmed from the physical board. The two Dunlendings options are excluded when Shadow is under siege or making a sortie. They are never drawn from or discarded into the Faction Event deck; selection among valid ones ignores initiative as required by General Rule 19.
- Confirming a recommendation removes precisely one Event ID from the hand (or the base Balrog card from the table) into the ordinary discard zone, or records a reusable Call to Battle without changing any deck. The first-round Black Captain Sorcerer draw, if the actual version and effect apply, is confirmed separately and draws from the played Event's matching deck; physical mode records the drawn printed ID. Neither a replacement draw nor combat card selection consumes another action die. A physically cancelled/forfeited combat effect still consumes its played Event card according to game rules; resolve alternate abilities yourself.
- Round history, eligibility answers, tie choice, pending Sorcerer draw and commitment are saved. Next round resets round-specific eligibility. Finish only after physical reconciliation; the app resumes the prior phase and does not spend the initiating attack die again. Normal die-spending movement and Muster are suspended during the active battle; board record edits remain available for reconciliation. Old manually tracked games retain the old checklist; existing managed decks and saves are not rebuilt.
- Reference: Quitch, Queller Bot for War of the Ring v3.2, CC BY-NC 4.0, pp. 2–3 and Battle p.14; supplied base card reference (Anniversary Edition), supplied almanac v77 pp.89–96, and supplied Warriors rulebook. This is a companion decision aid, not the entire game or a reproduction of the printed artwork/card text.
- Verification: 25 automated test suites, with new engine and production handler fixtures covering all battle branches, eligibility questions, tied choices and reloads, hand/discard integrity, repeated Call to Battle, both virtual and physical Sorcerer paths, no-card and retreat branches, exact-once commitment, both players’ phases and final-action entry. Run `for f in tests/*.test.js; do node "$f" || exit; done`. JavaScript syntax and archive integrity checked. Browser/mobile touch layout has not been verified on an actual browser, as a Chromium executable is not installed.

## v1.36 — Automatic Shadow Event playability

Managed Shadow hands now assess the Event half of each card using the saved board, Fellowship, politics, characters, siege status, relevant unused dice, faction presence and conclusive reserve exhaustion. The card ID distinguishes expansion replacements; no base prerequisite is silently assigned to a different expansion card.

- **Playable:** the tracked prerequisites and benefit are sufficiently established. Select the ordinary card action and confirm the actual physical resolution; the bot does not perform the effect itself.
- **Not playable:** a known prerequisite fails or the player has confirmed that there is no legal/useful effect. A known failure cannot be overridden by a generic Yes answer.
- **Check required:** the app displays the particular remaining condition(s). A large Yes/No choice confirms or rejects the card for the current situation. The hand can also mark a seemingly playable card as not useful, or recheck a previous physical answer. A hand-level approval applies to an ordinary Event die where appropriate; symbol-specific effects may require their own confirmation. Answers are scoped to a snapshot of the relevant state (and applicable die). They expire after actions or state changes; no derived playability flag is trusted from older saves.
- A pending preferred card is shown as a check, not a speculative card draw. Known blocked cards do not enter play recommendations or tracked Muster-card commits. The existing Event priority, deck and combat rules remain in place. If a higher-ranked known preferred card is available, lower-ranked ordinary candidates need not be checked first.
- Full 78-ID catalogue supported with conservative assessment for unresolved variants. Hunt pool contents, guide/Companions, Free Peoples die faces, physical reinforcement placement, movement/attack usefulness, and many expansion-specific conditions are intentionally still confirmed manually; cards with no proven prerequisite or effect evaluation fall back to checking the printed card. No additional state fields need manual entry, and no card effect, combat, political movement or casualties are executed by this module. Reconcile physical effects through the existing board controls after confirming the action.
- Rule sources: supplied Queller v3.2 General Rule 17, supplied Base Game Card Text Reference (Anniversary, 2025-01-11), supplied Almanac Expansions v77, supplied board/map aid. Existing managed cards and decks migrate in place without rebuilding or reshuffling.

Run `for f in tests/*.test.js; do node "$f" || exit; done` for the regression suite. New tests cover all catalogue IDs, positive/negative/unresolved prerequisites, expansion separation, invalidation, map settlement classification, reserve exhaustion, stale clicks, and exact-once application of a confirmed Event.

Validation: all 27 automated test suites passed. JavaScript syntax checked. Real browser/mobile touch verification remains pending because the Chromium binary is not available in this environment; the optional mobile smoke script has been updated for the new status controls.

## v1.37 — Event card decision priorities

The managed hand now has a single pure decision engine for the Event flowchart (Queller v3.2 p.12), including its separate Event 2 entry. It operates on v1.36's board-derived playability and the existing ordinary/Faction card zones. It does not execute printed card effects.

- **Ordinary Event:** seek a legal, useful preferred card first (Character symbol for Corruption, Army/Muster for Military). Among preferred choices, prioritize the full hand, then ordinary over Faction, then lowest printed initiative. For a normal Event result with no such card, draw preferred ordinary below four cards; with Warriors and at least four ordinary cards, draw Faction below three Faction cards; otherwise consider any playable card in the same full-hand/type/initiative order, or draw preferred ordinary if none is legal. A symbol-matched non-Event die cannot draw a normal Event card. The existing Lesser Minion Card Draw path draws from the preferred available ordinary deck only. If a priority deck is exhausted, continue to the next legal branch rather than spending a die for a nonexistent draw. The preferred ordinary deck remains Character for Corruption and Strategy for Military, with the other ordinary deck as the existing exhaustion fallback.
- **Event 2 (Corruption Phase 5, p.6):** when the Fellowship is revealed/on Mordor and a Character Event is held, try the Character-compatible die before the Event die. Prefer playable cards explicitly conditional on the Fellowship being revealed, then those capable of Fellowship corruption/Hunt damage or placing a Hunt tile; draw Character below four ordinary cards only when the selected result can draw. If no legal branch, continue Phase 5. In the corresponding Military Phase 5 branch (p.8), consider only the playable Fellowship-revealed Character card; do not apply Event 2's extra draw/corruption priorities. The next-action preview now identifies the actual die and opens its action prompt.
- **Warriors Faction Event:** separate Play and Draw die checks; the play hierarchy is preferred, then the recorded attack/move/muster role. A Play-only result does not automatically draw. A mixed result may reach its Draw branch after play is ruled out. Black Sails/Corsair movement is still resolved physically. These are broad printed roles; whether the action actually attacks the target or moves a mobile army is a tactical physical confirmation, not an automatic path/target solver.
- **Final equivalences:** equal priority cards are chosen using a stable pseudorandom ordering seeded from the existing game and die IDs, with no manual seed or extra counter. Repeated rendering, closing/reopening the modal and reloading the same state do not reroll an equivalent choice. Ordinary multi-phase initiative uses the first printed value (e.g., 3 for Mûmakil). An unknown candidate is checked only where it could change the result; missing printed criteria are queried separately from physical legality and saved with the card metadata. Unverified expansion flags are not assumed false. A known missing initiative or symbol is sent to Card details rather than guessing. The Fellowship-revealed play condition used by Event 2 is kept separate from the printed-term metadata used by the discard chart.
- **Discards:** each separate hand limit is enforced by the existing overflow workflow. Ordinary discard priority (not preferred, no revealed term, no placed tile, highest initiative) and Warriors discard priority (no faction picture, faction not in play, not preferred, no revealed term, no placed tile) are respected. The recommendation is definitive when known comparisons establish a winner; unresolved metadata that could change the winner is explicitly provisional. Equal confirmed discard choices use the same stable random approach. Discard is still confirmed by the player.
- No new regular state-entry requirement, no deck rebuild, no reshuffle of existing saves. Non-card army, muster, political, character movement, full Phase 5 tactical ordering and ongoing table-card effect execution are unchanged except that the Phase 5 card entries now pass the appropriate selection and die through to the card-action prompt. The player still resolves the effect physically and confirms the transaction exactly once.

Sources: supplied Quitch, Queller Bot v3.2 pp. 2–3, 6, 8, 12–13; supplied base Event reference and Almanac Expansions v77. Unsupported text/expansion metadata stays explicitly unresolved. This companion aid continues to store factual card identifiers and decision flags, not card images or full printed rules.

Validation: 28 automated test suites passed (including the production card-action handler and Phase 5 Event 2 entry). JavaScript syntax and archive integrity checked. Real mobile browser verification remains pending because Chromium executable is unavailable in this environment.

## v1.38 — Ongoing Shadow card lifecycle

The Cards panel now surfaces cards already in play separately from the hand and discard pile. Every identified on-table card in the standard base/expansion catalogue has a short factual effect reminder. The turn screen surfaces relevant physical checks and recorded expiry conditions; the combat screen also reminds the player about applicable passive restrictions. These are not printed card reproductions.

- Confirm an optional effect or removal with large buttons. A negative answer changes nothing; one-shot effects leave the table, repeatable effects remain, and effects with a once-per-turn limit cannot be recorded twice in the same turn. Confirm which printed disposition applies when that depends on the player's choices. Known expiry conditions (recorded Saruman/Witch-king elimination or Rohan activation) are surfaced as removal checks; no discards occur simply by opening a screen. A Fellowship position alone is never treated as a declaration. The history records confirmed uses, removals and bonus draws.
- Palantír of Orthanc: an actual eligible Event die playing an Event card with the Palantír in play triggers one extra draw. Ordinary decks follow the existing preferred-deck strategy with the other ordinary deck as fallback and the Faction deck as an eligible fallback when Warriors is enabled. Virtual draws are automatic when verified; a physical deck requires recording the drawn ID before proceeding, without spending another die. Hand overflow and physical Faction-deck renewal still use the existing workflows. The first play of the Palantír itself is a focused player ruling because the supplied clarification doesn't explicitly settle self-triggering. The potential Chief of the Ringwraiths draw overlap is confirmed to avoid a second draw for the same action.
- Existing table-to-combat Balrog handling stays in the battle assistant. All other board effects remain physically executed by the player, including Hunt rolls/tiles, card sacrifice costs, Keeper die changes, Captain of Despair Hunt Box transfers and the Kings Muster-as-Event substitution; reconcile changed app state where necessary. Opponent table-card management, full Queller blocking-card removal decisions, and automatic special-result conversions are not added in this section. Do not use the confirmation as a second action or duplicate a manually recorded draw.
- Existing saved hands, draw order and card zones remain intact; table history/bonus records are added only when needed. New pending draws are saved with the spent action die and must be resolved before advancing.

Validation: 28 prior suites plus focused lifecycle engine and production app integration tests. The latter test covers physical bonus draw across save/resume, no extra die, repeated clicks, and removal/trigger confirmation. JavaScript syntax and ZIP integrity are checked. No real mobile browser verification is available in this execution environment.

## v1.39 — Exceptional interactions and pre-live-test audit

- True Eyes are separated from extra Hunt dice; the physical Hunt Box count is not capped by the five-die Hunt roll maximum.
- Exact-die special actions for Messenger, Wild Faction, Barad-dûr, Keeper Eye/Lore, Great Sorcery and blocking cards; Captain of Despair uses resolved eligible Character results, not true Eyes. Sovereign corruption has a saved decision, physical result and exact Eye cost.
- Alternate Witch-king/Mouth variants; Chief's qualifying Character draw before Event resolution, no double Orthanc draw, Wormtongue protection, Uglúk revealed-Fellowship recruitment, Dark Chieftain combat-card forfeiture, verified Fellowship declaration removals, Sméagol card sacrifice and Fly, You Fools! physical trigger.
- Large existing choice buttons and confirm/cancel design retained. Removed technical map diagnostics and redundant milestone explanations from play screens.
- See **queller-v1.39-audit.md** for the 27-rule review, phase and expansion coverage, remaining manual decisions and supervised test scenarios. This is not full War of the Ring rules automation. Preserve physical battle resolution and do not invent untracked state or unknown card conditions.

Validation: all 32 automated suites passed. JavaScript syntax checked. Real browser/device testing and full-game adjudication remain pending.

## v1.40 — Live-test usability and card-effect resolution

- Fixed ordinary Free Peoples Leaders being labelled unidentified and excluded from value. Count regular Leaders and Nazgûl leadership once, including for mobility and grouped/individual army profiles. Removed the misleading blanket board-quality footer; show actionable regional warnings only for genuinely unidentified Shadow leadership or unknown character ratings.
- Editing a selected army now opens a region-specific compact sheet. Side and region are locked; the unit counts and large +/- controls are first, then a collapsed nation/character section. Mixed nation membership is preserved unless the player explicitly changes it. Nazgûl are counted figures rather than a unique character attachment. Cancel preserves the state.
- Event resolution shows concise functional instructions for all 78 IDs in the standard catalogue, based on the supplied base reference and expansion clarification document. The app automatically records known card disposition; for the On, On They Went example, set aside the 3/stop special Hunt tile until Mordor, then mark it in the pool. This is a special-tile record, not a virtual Hunt pool simulation. The player may confirm its permanent removal in Cards.
- Direct confirmed transactions support base special tiles, Morgul Wound, Candles of Corpses and recorded Hunt Corruption/reveal outcomes, Cruel Weather, base Denethor's Folly, The Day Without Dawn, The Lidless Eye, many recruitment cards, Hill-trolls upgrades, Balrog activation, Great Winged Creatures and ongoing table cards. Choose actual outcomes, eligible figures and legal regions when an effect depends on the physical game. Reserve and stacking checks reject ambiguous automatic recruitment; the board reconciliation route remains available for legal exceptional placement, casualties, attacks, faction effects, multi-region moves, etc. Detailed printed clauses for some expansion variants still need reference to the physical card.
- The card may open a saved pending effect before physical reconciliation. Use the board/other state tabs to record actual results; no additional die is spent for moves during that card's pending reconciliation. Return to Cards to finish; other normal actions remain blocked until resolved. Spear of Terror draws before the effect, and Orthanc extra draw follows a manually reconciled Event. No other hand/die transaction is recreated. Existing saves load with their current data; older Hunt tile effects are not retroactively inferred from the discard pile.
- This is deliberately not a complete automatic simulation of all Event effects. Faction transports/figures, extra draws from certain Event effects, combat resolution and exceptional expansion card results may still need physical confirmation and board edits. Use the printed card where the supplied reference lacks a complete clause. No new rule text or artwork reproduced.
- Validation: 34 Node.js test suites passed, including new event-resolution engine and production app integration tests, with actual Hunt-tile placement, Mordor transition, confirmed Corruption, recruitment, pending card reconciliation, Chief bonus sequencing, ordinary Leader valuation and selected-region army edits. JavaScript syntax and ZIP integrity checked. Physical phone layout still needs a live device check.

## v1.41 — Primary recommended Shadow action

- Shadow Actions now opens with a single prominent recommendation and its exact selected die. The remaining dice follow, with target selection and secondary action controls below. Necessary pending effect/corruption/battle panels still take precedence. The main button selects the army/card/action rather than relying on the player's map selection.
- Phase 5 skips a candidate whose necessary die is not available and continues its existing priority order. The concrete candidate selected by the branch (including Faction and special Event branches) is carried into the resolver rather than replaced by a generic result. Unchosen expansion dice are excluded. No invented action is spent simply because a die is left.
- For an Army move (including deterministic split/merge), the main action shows the origin and destination, opens a Yes/No confirmation, and updates the army/attached leadership using the exact recommended die. A second eligible Army movement is recommended on the same die; confirm completion after one if there is no suitable remaining movement. A Character-led mobile-army movement spends its Character-capable die after one move. An attack is only recommended automatically where aggression can be established from the recorded data, including a directly adjacent enemy profile.
- An attack opens the combat assistant with the attacking army and destination already selected, reserving the chosen die until combat is complete. Context is selected automatically only for an unambiguous field battle; the player still rolls, resolves casualties, retreats, sieges and reconciles the map. Cancel before committing a combat outcome does not spend the die.
- Concrete recommended Muster actions open directly at the physical Yes/No confirmation with all existing choices preselected. No returns to the editable form. Recommended managed cards use the exact hand-selection branch and card; the same v1.40 effect resolver applies tracked changes. A verified virtual draw is automatic from the primary button; physical draws still require recording the drawn ID.
- Character placement, Faction actions and other physical effects retain the named recommendation; if the Witch-king has a unique obvious mobile-army placement candidate with no recorded threats, propose that destination and update his recorded attachment on confirmation. More complex character/Nazgûl placements are not invented. Physical effects can reserve their die while the player updates the board or characters; this pending state survives reloading. Explicitly finish to spend the reserved die, or cancel without spending after undoing any physical changes. Inactive Balrog activation is offered as a fallback when the Use Balrog result is the remaining provable action.
- Existing dice remain available for legitimate manual alternatives. Automatic actions revalidate the recommendation and respect pending transactions, so duplicate taps, returning from a prompt, and invalid movement do not spend additional dice.
- Validation: 35 automated Node.js suites, including the production primary-action handler for exact-die movement, two-move Army and one-move Character limits, stale clicks, Muster defaults, preselected card, virtual draw, cancelled and completed attack, saved physical continuation, and unique Witch-king placement. JavaScript syntax and archive integrity checked. The browser executable is unavailable (Chromium launcher installed but browser binary missing), so actual physical-device layout remains for live testing.

## v1.42 — Skip impossible recommendations

- Main Shadow recommendation and applicable pre-commit resolution screens now have a large **Cannot do this — next choice** button. It excludes the rejected choice for this action, returns to the main recommendation and reruns Queller’s priority selection. Rejecting is separate from closing or cancelling a dialog.
- Rejected Event cards remain in Queller’s hand and are excluded across compatible action dice, including cards requiring physical legality checks or missing printed details. The next card, ordinary/Faction draw where allowed, or other action is selected normally. Combat card rejection is scoped to the current round; the card is retained.
- Army/Character moves and attacks are excluded by the particular army, origin and destination; Muster alternatives retain their mode/placement identity, including alternative political advances, minions and recruitment placements. Faction and other physical recommendation branches can be passed over without consuming their dice.
- No rejected action spends a die, discards a card, moves a unit or updates the political track. A pending physical draw or attack can be skipped before it starts; confirmation is required that no physical changes have happened. Already committed effects must still be completed or reconciled, not skipped. Mandatory phase steps retain their existing rules.
- Skipped choices survive reload and reset after a completed action, change of action scope (including a confirmed first Army move), or new turn. **Reconsider skipped choices** clears the current exclusions if the player changes their mind. If Queller has no remaining recommendation, the app leaves the dice unspent and exposes this reset rather than forcing an action.
- Validation: 36 Node.js suites passed, including new production-handler regression scenarios for rejected cards, movement, Muster, physical draws, saved physical reconciliation, attacks, combat cards, stale taps, scope reset and reload. JavaScript syntax and ZIP integrity checked. Actual mobile/browser layout still awaits live-device testing.

## v1.43 — Route-blocking attacks and manual movement override

- Fixed the pathfinder treating every intervening enemy army as permanently impassable. It now evaluates an attack into a directly adjacent blocker if doing so yields a strictly shorter route to the strategic target (or the alternative clear route does not exist). The shorter route permits no other intervening enemy army. If a clear route is equally short, choose the clear route.
- Conservative automatic decision: all recorded attacking nations must be at war; the army must have units and reliable recorded figure values, and its mobile value (excluding Saruman's leadership and the defensive bonus at its origin) must meet or exceed the blocker and any recorded target defender. Do not suggest these new attacks during a partial two-move Army action, when the origin/blocker is under siege, where known data is incomplete, or where a hypothetical advance creates an unsafe new threat. These conservative conditions are an implementation policy for Queller's mobile-army move/attack branch, not additional printed game rules. The route overlay ends at the immediate battle and the strategic target remains recorded separately; victory and advance are not predicted.
- **Choose a different move / attack** is available from Shadow recommendations (even when none is available), their movement/attack confirmations and the board's Shadow Move button. Select or change the army, choose an available Army/Character-capable die, and tap a pulsing adjacent destination on the focused map or its large region tile. An enemy destination is marked with crossed swords and starts the combat-card assistant. The player confirms physical legality and aggression when overriding. Movement uses the existing checked arrival transaction; friendly merges and attached figures update as before. A Character action uses one die, an Army action supports two distinct movements, and an attack reserves the chosen fresh die until combat is completed. No attack is permitted as the second half of an Army movement die. Cancel before confirmation changes nothing.
- The new route check is limited to an immediately adjacent blocker; it does not estimate multi-battle outcomes, alternate siege/transport rules, or guarantee a win. For exceptional recorded-state conflicts and results, continue to reconcile the physical board. The manual override bypasses the recommendation ranking, not core movement transaction constraints or the physical rulebook. Base art and save format unchanged.
- Validation: 38 automated Node.js suites pass, including the reconstructed Orthanc → Ford of Isen → Helm's Deep scenario, weaker/stronger opponent, skip-to-detour, neutral/equal route comparison, manual move/attack, exact die selection, duplicate confirmations, cancelled attack and completed attack. JavaScript syntax and ZIP integrity checked. Mobile layout and physical combat adjudication still require live playtesting.

## v1.44 — Battle state, political effects, Chieftains and expansion rolls

- Recommended and manually overridden Shadow attacks link the selected attacker to the recorded defending forces. The Free Peoples action sheet now also includes **Battle**, which asks for the attacker and defender and reserves one Free Peoples die. The standalone combat-card helper can link a board battle before card play; unlinked card-only use remains available.
- After physically resolving each combat round, enter the remaining regulars, elites and leadership figures with large +/- buttons, record elite reductions, and mark eliminated named characters. Continue to the next round or finish by recording the defender's withdrawal, destination, stronghold siege or elimination and the attacker's advance. Each confirmed round updates army and attached-character records; the attack die is spent only on completing an attack. The engine validates counts, recorded adjacent retreats and stacking, and rejects stale repeated confirmations. It does not roll combat or decide physical casualties. Partial attack/advance groups must be split or reconciled manually; special card/expansion effects and exceptions not represented by these controls still need physical adjudication.
- At commencement of a tracked attack (when combat-card/no-card selection is committed), each recorded defending nation is activated and advances one political step, capped at war, once for that whole battle. A recorded settlement capture has its separate political advance and updates control and the Shadow victory point total for originally Free Peoples settlements. Existing saves with missing nationalities or settlement ownership/type still require correction; no unknown nationality is guessed. Siege formation and ended siege flags are recorded.
- Recruiting any Kings Dark Chieftain now attaches them to their army. The Black Serpent contributes two leadership points, the Shadow of Mirkwood and Uglúk one each; movement, merge and battle elimination update their Kings record. Existing in-play Chieftains with an unambiguous recorded army are attached on load; if several armies occupy their location, use the army editor to select the correct one. Queller's published threat-based garrison and splitting policy remains exactly as in v1.43; no new minimum garrison is imposed.
- During the Shadow action roll, every recorded Ruler, Faction, Balrog and Gothmog die has a direct touch-friendly face selection, using the existing supported result vocabulary. Editing a Lesser Minion result resets its pending choice so the die-selection priority is recomputed. Confirming the roll still performs the required special die selection and Ruler discard. The previously missing Eye toggle image (including the Gandalf/Keeper and Ruler Eye controls) now uses the bundled Hunt icon. Free Peoples standard dice remain count-based; the Keeper Eye indicator records the distinction Queller needs.
- Automated validation: 40 Node.js suites, including the full recommended attack, multiple rounds, retreat and advance, loss/elite downgrade, political activation and capture, single expenditure, stale handlers, Free Peoples attack, siege, Chieftain elimination and selectable expansion faces. Existing 38 regression suites retained. Actual phone layout and physical rule adjudication await live playtesting.

## v1.45 — Expansion playtesting refinements

- In a linked, legal field-battle attack on a stronghold, defenders can withdraw before combat-card play. Choose whether the attacker advances to besiege or stops. If advancing requires reducing defenders to the stronghold's five-unit capacity, record the physical removals with the count controls. Political activation/advance is recorded once, no combat round or card is played, and the reserved attack die is spent only upon completion. The unlinked card-only helper still requires manual board reconciliation.
- Kings of Middle-earth now retains a Sovereign corruption focus across turns, with recorded corruption totals, tile counts, resistance, awakening and resolution status. After the initial approved Queller decision, resume the same eligible target at the next legal opportunity until corrupted; drop the focus if awakened or otherwise ineligible. The normal corruption attempt spends one rolled eligible Eye and is available only with at least two such Eyes remaining, once per turn. Enter actual physical corruption/tile results before confirmation. Card-specific corruption procedures retain their own rules.
- The Free Peoples action panel has an Awaken Sovereign action when Kings is enabled, with eligible choices and confirmation of the physical action. Awakening and the next-turn Ruler die are tracked. The Kings state editor also permits physical-card reconciliation, including corruption, location and awakening; not every exceptional character movement or ability is automated.
- Free Peoples Character movement and Hunt-related action default to the Fellowship: move/hide, record the actual progress, Ring corruption and visibility after the physical Hunt, and optionally update the location. Individual Companion separation/movement and led-army movement are available behind a separate button. One die is spent on confirmation.
- Card resolution and hand details show original, paraphrased playability conditions, physical instructions and disposition for the tracked standard catalogue, based on the supplied base-game card reference and expansion almanac. Combat-card guidance is expanded too. No new card artwork or verbatim card text is included. Where the supplied reference does not contain complete edition-specific clauses (including certain expansion combat, Faction and exceptional Event effects), the physical card remains necessary; these effects may require manual board reconciliation.
- Existing garrison logic is unchanged. All 41 automated Node.js test suites passed, including the new linked no-combat withdrawal, die/hand integrity, persistent corruption, one-Eye restriction, awakening, Fellowship-first flow and card-guidance checks. JavaScript syntax and ZIP integrity checked. Live mobile layout and physical adjudication still require playtesting.

## v1.46 — Aggregate character tracking and streamlined bookkeeping

- The Free Peoples army editor uses regulars, elites, total leadership, and optional special combat contribution (Captains of the West and other additional combat strength). The regular and elite counts continue to produce the ordinary combat-dice value automatically. The Queller v3.2 army valuation, leadership and combat caps, existing movement/target logic and garrison policy are unchanged. The optional bonus counter is separate from the Captain counter; do not count a Captain twice. Splits, merges, battle losses, siege withdrawal and retreats preserve the aggregate values and the selected army counts.
- Routine Free Peoples individual character movement and location entry are removed. Move Companions physically; change army totals only if their contributions change. The Fellowship stays on the main Character action sheet; other character movement is resolved on the physical board. Record particular card requirements and exceptional effects only when they matter. The Triggers & Fellowship page and the Free Peoples action menu provide status-only deployment/elimination switches for Gandalf the White and Aragorn. The expected standard Free Peoples dice count is calculated for the next roll, not added to a partially spent pool. Confirm the actual physical roll, including expansion dice. In battle results, an optional trigger-loss control records their elimination independently of army aggregate counts.
- Queller's Shadow minion deployments, versions, dice and special abilities continue to be tracked. Automatically maintained Shadow army associations, Nazgûl counts (including standalone figures), and optional exceptional army-assignment repairs remain available because they affect Queller decisions. When a Witch-king placement cannot be inferred, record which army he joined (or none) as part of that action, without routine position entry; the reserved die is spent only on completion. Dark Chieftains can be corrected by army assignment rather than a map-location field. Awakened Sovereigns are status-only and have no required location field; corruption focus, resistance, tile totals, ruled awakening eligibility, and next-turn Ruler dice are retained. Physical placement, Sovereign army leadership changes, exceptional Companion and card interactions remain the player's responsibility.
- When Gandalf the White and Saruman are both in play and Orthanc's garrison is vulnerable in a game without Warriors, ask whether a Companion is in Fangorn. The answer supplies the existing Ent-threat check and is invalidated after the next Free Peoples action. Individual Companion positions are not assumed. The old existing manual checks for card and expansion effects remain available.
- At Hunt allocation, enter the remaining Companions, including Sméagol or Gollum if present and excluding the Ring-bearers. The provided base-game tables and expansion almanac distinguish voluntary dice allocation from the maximum of five dice rolled in a Hunt: the former is limited by remaining Companions (one is always allowed) and available standard dice. Queller allocates the maximum legal amount in Mordor instead of blindly choosing five. Confirm whether a Free Peoples Fellowship action die was in the Hunt Box at the previous turn's end; that makes at least one allocation mandatory. Ordinary recorded Fellowship moves suggest this condition automatically, but guide and other exceptional effects may require correction. Rolled Shadow Eye results are separate.
- v1.45 and earlier compatible version-1 saves automatically convert attached Free Peoples characters into the same numeric leadership and other combat values. Named contributions are removed from ordinary army records to prevent double counting. Deployed trigger statuses and Shadow associations are preserved. Any already-linked legacy pending battle retains its old named-participant state until it completes, then converts. Current phase, cards, remaining dice, pending battle/card/physical action and turn state are preserved. Migration is idempotent on reload and JSON import. An unconfirmed temporary movement selection still does not spend a die or change the board. Export a backup from the old version first; browser local storage is not necessarily shared between differently located standalone HTML files. Import the backup into v1.46 if needed.
- Validation: 42 automated Node.js suites passed, including new migration, equality of pre/post valuation, export/import, pending attack/card action, mid-battle legacy draft resumption, aggregate split/merge/battle changes, status triggers, Companion allocation cap/mandatory minimum and contextual Ent threat. JavaScript syntax and ZIP integrity checked. A live Chromium mobile-viewport smoke test could not launch because the execution environment lacks a usable Chromium binary. Physical-phone playtesting remains necessary.

## v1.47 — Shadow leadership and expansion action recovery

- Shadow minions now retain their actual region and any army association. Deployments, army moves, splits, battle advances, retreats and elimination use the existing minion records; multiple named minions may share one army. Saruman stays in Orthanc and an inactive Balrog stays in Moria. Older attached figures are recovered from their army record where possible. Missing locations are explicitly flagged under Triggers & Fellowship; use **Correct** to record a known physical location without spending a die. Companion locations remain untracked.
- The army profile exposes raw and effective leadership. The effective leadership is capped at five and at the number of combat units; mobile leadership excludes immobile minions. Saruman's Isengard elite benefit is calculated for known single-nation Isengard armies. Mixed-nation elite attribution is not guessed. The existing army valuation formula and garrison policy are unchanged.
- Character recommendations now include legal led-army moves and attacks, individual minion movement and a coordinated Nazgûl redistribution. The latter prioritises placing one Nazgûl with the Fellowship when legal, then useful leadership in priority armies; planned named arrivals are included in the capacity calculation. Unallocated Nazgûl stay where they are. One Character die covers the entire character-movement batch. Ground and flying movement restrictions, hostile strongholds and friendly sieges are checked against the recorded board, with physical legality confirmation before commitment.
- **Reposition minions / Nazgûl** allows manual batches or named moves using large choice buttons. Standard and compatible Ruler/Lesser Minion results are selected automatically where appropriate. Character-die attacks enter the existing player-resolved battle flow and spend only the reserved die when the action completes. The previous skip and manual army-route options remain available.
- Nazgûl recruitment continues through the existing Muster priorities, with ordinary figures in standalone stacks included in the total, and selection constrained by available figures and actual eligible armies/settlements. Standalone leadership does not become an attacking army or prevent a normal army's arrival.
- **Use Balrog** now activates an inactive Balrog or recommends a legal active Balrog movement/led-army action or attack. The player may override or reject an impossible recommendation; no action spends a die twice.
- Kings: the rolled Ruler result picker uses the standard six symbols described in the supplied Kings rulebook. A legacy invalid result in the roll phase must be corrected before confirming. Already committed historical actions are preserved. The extra Ruler die/discard process considers the actual rolled results, Hunt/Mordor and ongoing corruption context; it keeps the existing approved Standard result discard priority. The retain-Ruler-Eye choice remains overridable. The decision to retain an Eye is an Extended Queller heuristic and not a published base Queller rule. The optional Dismay-token mechanics remain physical-board decisions; record the resulting actual roll rather than tracking those tokens in the app.
- No new Free Peoples character bookkeeping. Unknown special character/card restrictions and ambiguous army composition still require physical confirmation. Existing saves remain compatible; export a backup from the preceding version and import into v1.47 if the browser does not share local storage.
- Validation: 43 automated Node.js suites passed, including multi-minion leadership, fixed/flying/ground placement, exact once-only spending, automatic and manual Nazgûl batches, Ruler Character attacks, Balrog activation/movement/battle, Ruler Eye decisions and correction/save recovery. JavaScript syntax checked. Mobile Chromium launch was attempted but unavailable because the installed launcher points to a missing executable; the new choice-screen interactions were exercised in the app-level fixture, not visually verified on a real browser or phone. Physical playtesting remains required.

## v1.48 — Special die recovery and pool audit

- Balrog Character + Remove / Eye + Remove and Gothmog Army + Remove / Eye + Remove display the star explicitly. The selected Lesser Minion's exact physical die kind and face are saved when the Action Roll is confirmed, before transfers or action resolution. An Eye enters the Hunt Box; its physical die identity remains available for recovery.
- Lords rulebook pp. 11–13, 24 and 26: use the selected result this turn. On the next Recover Action Dice phase, permanently remove the selected starred Lesser Minion die if the Witch-king (either version) is still in play. If he is not in play, retain the die. A star on the unchosen die is not a removal. Gothmog's die is also removed if the Black Captain is in play; a removed/eliminated Lesser Minion loses its die at recovery. A die's removal does not itself eliminate or deactivate its figure.
- A roll warning and end-turn recovery notice explain the selected result and timing. The removed flag is persistent and removes the die from all subsequent roll capacities. For older saves with an already-missed recovery, open Lords status → Edit exceptional state and toggle **Special die permanently removed** before confirming a roll or at turn end. This is a physical-board correction, not an automatic inference about earlier turns whose result was not saved. A legacy save with an unambiguous surviving chosen die is recovered automatically. Existing saves and action/card transactions remain compatible.
- Kings and Warriors audited: the Ruler discard remains restricted to the Ruler or an eligible non-Eye Standard die, never a Lesser Minion or Faction die. Ruler and Faction Eyes retain their physical die records after Hunt transfer. Losing the last Chieftain or Faction leaves its current confirmed roll intact; the next roll excludes that die. A later eligible entry restores the pool on the following turn. The Free Peoples Ruler adds a rolled die but requires a discard, so its default usable-dice count no longer increases by one. Free Peoples Keeper and Faction choices remain physically resolved and the entered usable Free Peoples dice count is authoritative. No new companion tracking.
- Roll confirmation validates each expected special die separately in addition to the Standard count and legal faces. Missing, duplicate, stale and ineligible dice cannot silently substitute for another. The approved Queller dice prioritisation, army valuation, garrisoning and faction/corruption preferences are unchanged.
- Validation: 44 automated Node.js suites, including a new production-app regression covering actual roll confirmation, both star results, both Witch-king versions, late arrival/early elimination, one or two Lesser dice, unused/unchosen stars, save/reload, missing physical die record, legacy correction, Ruler/Faction eyes and lifecycle, and strict roll validation. Browser/mobile visual validation not performed.
