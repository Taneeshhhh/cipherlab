# CipherLab contributor guide

CipherLab is a browser-based education platform for cryptography, information security, and privacy-preserving computing. [PLAN.md](PLAN.md) tracks scope, release priorities, and verification. [DESIGN.md](DESIGN.md) records the design system and experiment layouts.

## Working agreements

- Complete one phase at a time. Use the approved roadmap to determine what enters each release. Ask before expanding scope.
- Coordinate through the main agent and run at most two subagents concurrently. Assign exclusive files or directories before work starts. Prefer lightweight models for routine work when available. Use separate worktrees when integration or overlap warrants them. Keep reports to changes, verification, and blockers.
- Keep number theory in independently testable TypeScript functions. Use `BigInt` for RSA and Diffie–Hellman arithmetic and `crypto.subtle.digest` for SHA-256. Derive displays, diagrams, and walkthroughs from actual calculations. Hardcoded inputs are fine for examples and hardcoded expected outputs belong in test fixtures.
- Register each public experiment with a unique stable ID, category, difficulty, prerequisites, related entries, release, status, execution mode, and limitations. Planned and engine-ready entries use previews. Switch to available with a lazy page loader after end-to-end verification.
- Write educational content as Intuition, Mathematics, and Research using the shared learning content contract. Put terminology, input-only example presets, and references at the level where they help. Reuse the registry for prerequisites and related experiments. Calculations shown by a functional lab come from its engine.
- Keep mathematical traces, browser cryptographic adapters, isolated protocol models, and visualisation state separate. Extract shared components when verified modules establish reusable behavior. Keep simulations on synthetic inputs and disclose simulated values where they appear. Use established implementations for production-style operations and FHE.
- Keep messages, exponents, and other experiment values in browser memory. App URLs contain route identifiers only. Avoid telemetry, remote runtime assets, and logging or storage of experiment values. Label RSA and Diffie–Hellman as educational simulations and explain what production protocols require.
- Use the existing Playwright setup as the starting point. Test the application in a browser, inspect captured screenshots, and report the commands and results actually observed. Start with two focused visual refinement passes. Record any unavailable checks and why.
- Keep this guide focused on durable constraints. Update phase status and decisions in `PLAN.md` after each phase.
