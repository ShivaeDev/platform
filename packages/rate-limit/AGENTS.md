# @shivaedev/rate-limit

This package lets an application express a per-key budget once. The counters live in the application's PostgreSQL database. Applications own key names, identity and policy; the package owns atomic admission and a typed refusal with a useful retry time.

Preserve atomicity first, native Effect services and clocks second, and a small API third. A window starts with its first call, and a refusal does not extend it. A count must survive the failure of the operation it guards, so it never joins the caller's transaction.

Read the [README](README.md) for composition and limits, and the repository's [AGENTS.md](../../AGENTS.md) for checks and releases.
