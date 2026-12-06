# Shuffler

**Start with [`VISION.md`](VISION.md).** Read it before proposing mechanisms, interfaces, sounds, lights, displays, or product copy.

The [`README.md`](README.md) maps the market research, cross-domain mechanisms, Mark 1 site brief, and architecture options.

## Role of This Repository

This repository is an **autonomous product-engineering ground** — pushing how far frontier agents can carry clean-sheet mechanical, acoustic, electrical, and furniture engineering for real manufacturing in Derek's garage without requiring his constant hands-on involvement.

- **Informed by `homesodamachine`, completely independent from it:** Design for the real shop capabilities proven there (laser-welded stainless, SendCutSend sheet metal, Bambu PET-GF/PETG/TPU printing, ESP32/RP2040 firmware, custom PCBs, COTS industrial rollers and silent drives), **never** forking, copying, or interfering with `homesodamachine`.
- **Push deep autonomously:** Don't stop early out of caution about "over-engineering before physical builds" — carry CAD, tolerance/kinematic simulations, acoustic models, BOM sourcing, PCB layouts, and bench-rig specifications as far as falsifiable engineering allows so Derek has real, reviewable progress whenever he checks in.

## Mark 1 Target

**Mark 1 is Derek's own dining room** ([`docs/mark1-dining-room.md`](docs/mark1-dining-room.md)): replacing his existing rectangular dining table with a rock-solid, zero-wobble card-and-dining pedestal table (~50–54" soft-square/round, cordless LiFePO₄-powered, sub-35 dB) that proves itself on the battlefield of family game night. Mark 2 (additional family homes) and standalone commercial packaging follow Mark 1's lessons.

## What Counts

Every sensory choice — how the machine accepts a deck, how it offers the deck back to be cut (or not), every sound, movement, light, and display (or deliberate absence of one) — is part of the table ritual and must be chosen intentionally.

Falsifiable acceptance targets govern the engineering: decibels at 1 m in a reflective vaulted room, jams and unrecovered double-feeds per 10,000 cards across worn family decks, statistical randomness audits, zero table wobble under load, and whether the machine earns its seat at family game night.

## Working in This Repo

- Work directly on `main` and keep current with `origin/main`.
- Describe current state in living docs; Git keeps history. Skip "was X, now Y" residue and unasked defenses.
- No speculative dates or timelines; record milestones after physical hardware exists.
- This repository is **public**. Keep private personal details (home street address, raw builder blueprints, private biography material) out of committed files.
