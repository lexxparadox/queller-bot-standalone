# Queller companion — v1.39 implementation and pre-play audit

**Release date:** 18 December 2026  
**Baseline:** v1.38. **Scope:** standalone, mobile-oriented physical-board companion; Shadow decisions, not a digital recreation of the board game.  
**Readiness:** candidate for supervised live testing, not certified rules-complete. This audit separates automatic decisions, decisions requiring physical confirmation, and remaining limitations. Battle rolls, casualty allocation, retreat execution and printed card effects remain the players' responsibility by design.

## 1. Findings and remedies

| Severity | Finding from baseline review | v1.39 disposition |
|---|---|---|
| Critical | The number of Eyes tracked could be truncated by the five-die Hunt roll cap. That cap limits dice rolled, not dice physically in the box. | Separate genuine Eyes, initial allocations, and Character dice added by Captain of Despair. Keep the full count; use only the legal roll limit at the table. Repair recoverable capped-roll state from old saves. |
| High | A spent die and a separate optional-event confirmation could account for the same action twice, or a required subsequent draw could be missed. | Contextual exact-die transactions, once-per-turn checks, saved pending bonus and effect, exact-once card movement. |
| High | Corruption of a Sovereign needed an actual Eye cost, per-turn eligibility, and a stable target decision even when there are no normal Shadow dice left. | Save the weighted choice, spend one true Eye only on confirmation, record physical outcome and tile count, and continue the turn. Preserve the user-approved Extended Queller priorities. |
| High | Alternate Witch-king and Mouth abilities were not consistently distinguished. | Variant fields; legal recruitment checks, version switch, Great Sorcery and Messenger alternatives, Chief bonus draw before a qualifying Character Event, and no double bonus from Orthanc. |
| High | Keeper Eyes, Captain of Despair and Palantír of Barad-dûr had reminders but incomplete actual state transitions. | One explicit roll change, separate Hunt transfers, and a single Muster-as-Event conversion. Record exact die IDs; physical eligibility still confirmed where the board record is insufficient. |
| High | Dark Chieftain and card-sacrifice exceptions could be manually resolved with no hand reconciliation. | Uglúk revealed-Fellowship recruitment option; optional legal combat-card forfeiture linked to the selected chieftain; explicit Character-hand or self-discard for We Won't Go Back. |
| Medium | Some actions allowed confirmation text that did not identify the cost or required physical trigger. | Context-specific Yes/No confirmations, cost selection, pending-action gating, and declaration-specific removals. |
| Medium | Internal implementation notes surfaced on player screens. | Remove implementation milestone copy and technical adjacency construction text; consolidate flowchart diagnostics under optional Other actions. Keep only instructions, rule explanations, reconciliation warnings and functional feedback. |

## 2. Rule-by-rule review of Queller v3.2

Source: Quitch, *Queller Bot for War of the Ring*, v3.2, pp. 2–3 (glossary and General Rules), p. 4 (initial targets), pp. 5–14 (flowchart sequence). The following is a functional audit against the supplied references and code, not a transcription of the rulebook.

**A** = substantially automated in recorded scope. **H** = hybrid, physical confirmation or incomplete tactical state required. **M** = player-managed or incomplete automation; do not infer a guarantee from a suggestion.

| Rule | Rating | Implementation and residual issue |
|---|---|---|
| 1. Game legality takes precedence | H | Core die, phase, map-adjacency, reinforcement and card gates. Player must reject a choice prohibited by an unresolved card, figure, border, siege or other physical condition. |
| 2. Avoid losing or missing immediate win | M | No exhaustive endgame search. Check victory/corruption consequences, including immediate exceptions, before acting. |
| 3. Equivalent options chosen randomly | H | Stable tie selection for cards and recorded weighted Sovereign choice; many legacy tactical rank ties are deterministic. |
| 4. Avoid creating threats; split if appropriate | H | Threat comparison, split-plan evaluation and map guidance; physical split execution remains manual. |
| 5. Siege adjacency | A/H | Tracked siege and garrison relations enter board evaluation; correctness depends on siege records. |
| 6. Leave specified Hunt figures when moving | H | Physical composition, faction and Hunt circumstances must be checked; no fully automatic detachment planner. |
| 7. Closest target may change | A/H | Target is recomputed from the recorded post-move board rather than fixed indefinitely; missing state can change the result. |
| 8. Move faction figures with armies | H | Recorded pieces move with army; player reconciles faction-specific movement. |
| 9. Evaluate both Army moves together | H | Two-move use and re-evaluation supported; no exhaustive joint move search across all resulting states. |
| 10. Sacrifice units to sustain card play only while aggressive | M | Player allocates casualties and confirms aggression/usable card conditions. |
| 11. Free Peoples commits their card first | A | Combat workflow gates Shadow recommendation on player commitment, without asking for opponent hand details. |
| 12. Use corresponding decision flowchart for card effects | H | Event/strategy/die and ordinary card priorities connected; individual printed cards may require physical resolution and the relevant flowchart. |
| 13. Attack only with aggressive armies | H | Army value and aggression model gate tracked recommendations; board completeness matters. |
| 14. Army decision for cards removing opposing armies | H | Army target evaluator available; card-specific removals are resolved physically, not all mapped automatically. |
| 15. Remove a blocking card when trying its blocked action | H | New contextual removal workflow, exact die charged. Player identifies the actual block, valid removal cost, and affected action; opposing cards are not tracked wholesale. |
| 16. Use ongoing effects at earliest opportunity | H | Contextual reminders, trigger/expiry controls, specific bonus and die hooks. Not an automatic scheduler for every table effect. |
| 17. No illegal, ineffective, redundant, passive-attack Event | H | Playability engine rejects known failures, prompts for unresolved printed criteria/usefulness; player must verify all clauses. |
| 18. Fly, You Fools! | H | Explicit physically triggered d6 result and loss on 1 recorded once per game; promo card not automatically included in ordinary deck. |
| 19. Random legal Call to Battle | A/H | Player indicates valid options; stable randomized choice ignoring initiative; no ordinary hand card discarded for reusable call. |
| 20. Nazgûl excludes Witch-king | H | Separate character records/leadership, relevant combat conditions physically checked. |
| 21. Do not use ineffective character ability | H | Tracked variant, cost and state prerequisites; confirm actual usable effect. |
| 22. Correct die for corresponding flowchart | A/H | Exact identity, phase and symbol checked; some nonstandard ability selection needs player confirmation. |
| 23. Discard random nonpreferred die | H | Existing roll/discard decision controls; user-approved Kings Ruler policy is deliberately an Extended Queller rule, not a claim of published Queller behavior. |
| 24. Mixed result and Messenger fallback | A/H | Mixed result available after preferred direct result; explicit Messenger change of a Muster when no Army-compatible die. Variant must match the figure actually used. |
| 25. Wild Faction only if needed Shadow result missing | A/H | Explicit conversion, missing-result gate, original die type retained for audit, no post-spend reversal. Player chooses the required normal flowchart. |
| 26. Rotate unavailable muster unit type | A/H | Recorded reserve checks and rotation; physical figures remain authoritative. |
| 27. Voice of Saruman priority | A/H | Muster evaluator and options; exact upgrade/recruit composition and Orthanc threat confirmed. |

Glossary: calculated army value, target ordering, mobility, garrisons, threat and shortest paths are implemented in the tactical evaluator. These operate on **recorded** army compositions, status, map graph and politics. They cannot infer unrecorded physical pieces, hidden information, every special card, or every alternate movement route. Preferred hand symbols and separate hand sizes are evaluated in the card modules. No Free Peoples hand is required.

## 3. Phase and expansion coverage

| Area | Current coverage | Live-test limitation |
|---|---|---|
| Setup and Hunt allocation | Starting armies, dice pools, active extra dice, strategy roll/Hunt allocation guidance, separate Eyes vs non-Eyes | Set the physical Hunt Box and special tiles; do not treat the app as a Hunt-tile drawing engine. |
| Action roll | Base result capture, special dice, one selected Lesser Minion result, Ruler discard, Keeper Eye change, activation | Cross-check actual icon/result and legal source when every expansion is enabled. Ruler face list remains inherited: confirm against physical dice. |
| Free Peoples turn | Passing checked against unused Shadow dice; spend recorded count; optional quick map movement; no demand for opponent hand | Physical political/card/character effects may need reconciliation. |
| Shadow strategy and action | Flowchart suggestions, movement transactions, muster, political advance, Event selection, special actions | Some tactical decision branches remain advisory; actual target selection and ability costs may depend on physical context. |
| Movement and battle | Exact die usage, two Army moves, map updates, merges, arrival/siege checks, per-round combat card selection | Physical battle outcome, leadership sacrifices, retreat, combat roll, casualties, stacking and capture reconciliation. |
| End of turn | Pending draws, outstanding Captain checks, hand limits and refresh of action context; save/export/import | Complete all physical end-of-turn checks, victory conditions, Hunt pool effects. |
| Base | Dice, standard deck identifiers, standard combat/event decision priority, muster, minions, Orthanc, Wormtongue | Many card effects and Elven Ring transactions remain physical; no complete simulator. |
| Warriors | Faction die and Wild fallback, faction state, separate Faction deck, faction draw/play and discard, legal Call to Battle selection, table prompts, Corsair/Hunt checks | Faction figure routes, losses, recruit costs, attacks, Ent/Eagle effects and other exceptional Faction effects are physical. |
| Lords | Lesser Minion selection per prior approved priority, Balrog/Gothmog deployment and Remove results, alternate Witch-king/Mouth choices, Chief/Sorcerer separation, Great Sorcery, Messenger, Lore of Elven Rings, Captain of Despair, We Won't Go Back | Physical Keeper choices and Ring/Companion effects, Balrog activation, special tile draws, all card-specific effects, and alternate version placement must be confirmed; no inference of hidden state. |
| Kings | Ruler discard preference, Sovereign status/awakening/corruption choice and spent Eye, Dark Chieftains, Uglúk extra recruitment, combat forfeiture, Barad-dûr conversion, Kings card variants | Physical Dismay, Council, Sovereign tiles and corruption outcomes, exact special combat eligibility, and uncommon interactions need physical resolution. FP sovereignty effects not exhaustively simulated. |
| Mixed expansions | Separate namespaces for replacement cards, source die preserved during conversion; no doubled Chief/Orthanc draw; Witch-king/Wormtongue interaction; original Lesser die identity retained | Not an exhaustive combinatorial proof of every simultaneous card/character exception. Provisionally resolve ambiguous interactions using physical rulebooks and record the ruling. |

Extended Queller strategy (Lords and Kings) is the user's prior approved house-bot extension. Queller v3.2 itself describes base and Warriors support; the extra strategy is not attributed to Quitch.

## 4. State, architecture and interface audit

- `queller-engine.js`: decision helpers for value, mobility, targets, threat, die flowcharts, strategy and moves. `muster-engine.js`: legality/placement transactions. `app.js`: state, UI, physical reconciliation and phase routing.
- `card-catalog.js` plus `card-engine.js`: expansion-aware identifiers, hand/remaining/table/discard partitions, draw modes and verification. Card image/text assets are not reproduced. `event-selection.js` and `event-playability.js`: strategy and legality separated from execute/confirm. `combat-engine.js`: round-scoped card selection. `table-effects.js`: ongoing lifecycle and saved bonus draws. New `exception-engine.js`: bounded special transactions. History records die identity and the actual confirmed cost.
- Verify one owner per managed card; no discard of an unavailable card; no extra die spent by a bonus draw; no re-use of a spent/converted die or a resolved corruption decision; action cannot be advanced while its mandatory draw/effect is pending. A confirmed exception must match current eligibility; closing a prompt is not confirmation.
- Save compatibility: retain existing cards, zones, draw order and phase; new records added where applicable. Capped legacy Hunt state may not be fully recoverable if dice were edited away. Export your old save and physically reconcile the Hunt Box and variants on the first resumed turn.
- UI review: eliminated developer-facing adjacency-statistics notice, old milestone explanations, redundant confirmation narration and excess flowchart text. Retained actionable cautions (e.g., physical cost, unknown leadership, hand capacity, phase and pending draw); labels and development comments in source files are not player-visible. The established brown/gold choices and large Yes/No controls are retained; search for large lists and choice-card adapters remain. Technical details belong here and in the README, not the play screen.
- Security/robustness: local standalone app, no external service needed, local save and import/export. User-controlled labels displayed via existing escaping helpers. This is a functional source review, not a penetration test or exhaustive malformed-save fuzz campaign.

## 5. Remaining risk register — before claiming complete automation

**High:** immediate-win/loss lookahead (Rule 2); complete two-Army-move tactical search (Rule 9); missing or stale physical state can make suggestions wrong. These are explicit player oversight points; do not equate a valid transaction with optimal Queller play.

**Medium:** automated decision/trigger coverage for every printed card paragraph and compounded expansion effects, tactical equivalent-choice randomization across legacy branches, correct character attachment/leave-behind behavior, special faction effects and Ring/Sovereign token effects. Card prerequisites not inferable from tracked data are physically confirmed. A declaration in a city absent from the tracked settlement record requires setting that region's type and owner or manually removing the applicable card. The alternate-version and Uglúk workflows still need board/legal placement confirmation. Some promos and uncertain catalogue flags are outside automated deck decisions. The Great Sorcery and blocking-card tools execute the confirmed cost, not the board effect. Combat-card forfeiture supports an ordinary hand card; other possible sources must be handled physically.

**Low:** real phone layout, touch behavior, orientation, local storage differences, and prolonged performance. No actual browser executable was available in this environment; DOM integration fixtures are not a substitute for device testing.

## 6. Supervised test plan

Start with fresh games and retain a v1.38 export as backup. Use physical dice, board and rules to check the app, and record version, turn, expansion set, action, before/after dice, expected result and screenshot on a mismatch.

1. Base-only: roll, compare pass permission, move two armies with one Army result and a partial action, merge, muster, fight at field and stronghold, spend final action and finish turn.
2. Repeat with all expansions enabled. Force more than five true Eyes into the Hunt Box, add Captain of Despair Character dice, and check the difference between total and genuine Eyes. No double transfer on reload.
3. Lords: force both Lesser Minion dice including Eye+Remove; test selected die, Keeper Eye and Lore change once, minion introduction/removal, both Witch-king variants, Wormtongue, Chief draw before resolving a Character Event with Orthanc already out, Mouth version and Messenger.
4. Kings: check Ruler Eye preference/override, other Ruler discard, corruption with at least two true Eyes (including when there are no ordinary dice left), target unavailability, exact cost and tile result, decline and reload; Uglúk next to revealed Fellowship, different chieftain combat substitutions, Barad-dûr once per turn.
5. Warriors: Wild result with and without matching standard die, separate Faction draws and hand limit, Call to Battle repeatability, faction movement and table effects.
6. Cards: real and virtual deck modes, hand overflow, draw before resolving Chief Event, Orthanc single bonus, Sméagol tile only during a Hunt and legal hand/self-discard, actual declaration vs merely occupying city/stronghold, card removed physically, rejected/cancelled actions. Close/reopen dialogs and reload in each pending state.
7. Check mobile portrait and landscape: board back navigation, pulsating move target, long choice cards, long names, no cramped checkboxes, no obscured Confirm button, and no debug/implementation notices.
8. Complete at least one entire game; log each ambiguous decision. Use the printed rules as authority, not inferred automation. Findings can be prioritized into post-test patches.

## 7. References

- Supplied Queller v3.2, rules/glossary pp. 2–3 and action flowcharts pp. 5–14; published Queller work credited to Quitch (CC BY-NC 4.0).
- Supplied second-edition game tables r3.0, Lords game tables r2.0 and expansion rulebooks.
- Supplied Base Game Card Text Reference (2025-01-11) and War of the Ring Almanac Expansions v77; especially clarifications for Spear of Terror, Witch-king alternatives, The Lore of the Elven Rings, Captain of Despair and We Won't Go Back.
- User-approved Extended Queller Lords/Kings rulings and the prior v1.38 implementation notes. Where the recorded data or reference remains insufficient, retain explicit physical checks rather than inventing printed rules.

## 8. Executed validation

- 32 Node.js automated suites passed (30 previous suites plus 2 new exceptional-interaction suites).
- Regression coverage includes pure evaluators and production DOM-handler fixtures for dice capture and selection, legal passing, movement and arrival, muster, strategy/Phase 5, separate deck management, Event eligibility/priorities, combat, table-card lifecycle, and action/phase transitions. New fixtures cover true Eyes vs Captain dice, conversions and undo, Keeper changes, saved corruption decision and repeated-click rejection, variant switch, Uglúk, actual declaration, blocking-card removal, Chief pre-effect physical draw and pending-effect routing. The existing combat test also exercises actual Chieftain forfeiture, invalid leader rejection, exact-once discard and unchanged dice count; the table effect test checks a valid Character-hand sacrifice and rejects keeping the card for free.
- JavaScript syntax validation completed. The optional real-browser smoke script was not run; no Chromium executable was available. This does not claim browser/device, full-game, or independent referee validation.
- Reproduce locally: open a terminal in the extracted app directory and run `for f in tests/*.test.js; do node "$f" || exit; done` with Node.js installed. Node is not required to play the standalone app in your browser.
