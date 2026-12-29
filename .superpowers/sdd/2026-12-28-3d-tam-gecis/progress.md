# SDD ledger — plan: docs/superpowers/plans/2026-12-28-3d-tam-gecis.md
Ruling: Local edits and tests only — spec forbids git, release and screenshots — no commit-based review.
1 → 2,4,5: sites and framing retained, extension plots added.
2 → 3: Bay settles once and assistance follows one roster job per island.
3 → 4: staff and vehicles share instanced geometry buffers.
4 → 5: parking changes the customer path at departure. Service and active shop sales share settlement.
5 → 6: V6 snapshot now stores optional motel occupancy and projects the unpaid remainder of prepaid deliveries as stock.
Task 1: complete (prior turn)
2–5: implemented. TDD red to green on staffing, models, coverage, lots, incidents, turns, guest persistence and delivery carryover. 88 tests passed. Additional checks in progress.
Task 6: first 3D browser run passed, first roundtrip lost diesel, corrected, roundtrip passed. Initial 35 min build running separately.

Task 2: complete — rolling, hose, shared geometry, single settlement.
Task 3: complete — roster roles and break/full shift tests.
Task 4: implemented — reviewer findings on parking exit and timing fixed, route tests added.
Task 5: implemented against local classic source. Full playthrough parity not certified.
Task 6: automated desktop and browser verification complete. 99 tests, type check, build, 3D and roundtrip passed. Both 2100 s runs passed on interim builds, final 180 s run passed. Physical-device FPS and visual review remain unmeasured.
Ruling: keep classic default until physical and visual verification. No git, publication or screenshots.
