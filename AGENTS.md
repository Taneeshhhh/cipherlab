# CipherLab contributor guide

CipherLab is a browser-based cryptography playground. Version 1 includes the landing page and the RSA, Diffie–Hellman, and SHA-256 labs. [PLAN.md](PLAN.md) tracks phase approvals, architecture, ownership, and verification. [DESIGN.md](DESIGN.md) records the design system and lab layouts.

## Working agreements

- Complete one phase at a time. Application work starts after approval of Phase 1. Ask before expanding scope.
- Coordinate through the main agent and run at most two subagents concurrently. Assign exclusive files or directories before work starts. Prefer lightweight models for routine work when available. Use separate worktrees when integration or overlap warrants them. Keep reports to changes, verification, and blockers.
- Keep number theory in independently testable TypeScript functions. Use `BigInt` for RSA and Diffie–Hellman arithmetic and `crypto.subtle.digest` for SHA-256. Derive displays, diagrams, and walkthroughs from actual calculations. Hardcoded inputs are fine for examples and hardcoded expected outputs belong in test fixtures.
- Keep messages, exponents, and other experiment values in browser memory. App URLs contain route identifiers only. Avoid telemetry, remote runtime assets, and logging or storage of experiment values. Label RSA and Diffie–Hellman as educational simulations and explain what production protocols require.
- Use the existing Playwright setup as the starting point. Test the application in a browser, inspect captured screenshots, and report the commands and results actually observed. Start with two focused visual refinement passes. Record any unavailable checks and why.
- Keep this guide focused on durable constraints. Update phase status and decisions in `PLAN.md` after each phase.
