export const USAGE = `Usage:
  quality lint [--config <file>] [--fast | --full | --rule <id>...]
  quality ci [--coverage]
  quality setup [--config <file>]
  quality fix [--config <file>] [--rule <id>]...
  quality baseline merge <ancestor> <current> <other>
  quality baseline install-driver
  quality baseline write [--config <file>] [--rule <id>]...
  quality baseline prune [--config <file>] [--against <ref>]
  quality baseline tighten [--config <file>] [--staged]
  quality hooks install [--config <file>] [--force]
  quality hooks uninstall
  quality hooks status
  quality hooks pre-commit [--config <file>]

ci                Check pnpm peers, then run the application scripts lint, typecheck, build and test. Runs every step, then lists the ones that failed and exits 1.
setup             Install the Quality hook when the current folder owns a .git entry; skip unversioned and enclosed apps.
lint              Run the fast rules, or every rule when CI is set, CLAUDE_CODE_REMOTE is true or --full is given.
                  A fast run names the deep rules and deep halves it skipped and sets aside the baseline entries and exceptions they own.
                  With --rule, run only the named rules, deep halves included. That is not the whole gate.
                  Exits 1 on an error-level violation, a file over its baseline, a stale exception
                  or a baseline entry for an unknown rule.
fix               Sort every package.json, apply Biome's lint fixes, unsafe ones included, its assist actions and formatting, then format again.
                  With --rule, apply only that rule's safe mechanical fixes and report remaining findings (exit 1), including baseline debt. Unsupported rules exit 2.
baseline merge    Merge Git baseline versions into <current>: deletions win and counts take the minimum.
baseline install-driver Configure only the repository-local merge.quality-baseline.driver setting.
baseline write    Record every current finding, or only the named --rule ids, including findings in unchanged files.
                  Fix what you can first; review each case of new rules and report misreads to Platform.
baseline prune    Drop fixed debt, lower entries to what is left and carry entries to files git saw move. Never adds or raises an entry.
baseline tighten  Prune only the entries of files changed since HEAD, or with --staged, in the index.
hooks install     Install the git pre-commit hook, shared by every worktree, that runs hooks pre-commit. Keeps a hook that is not quality's
                  unless --force replaces it.
hooks uninstall   Remove quality's pre-commit hook. Keeps a hook that is not quality's.
hooks status      Check that git's effective hooks path runs Quality's pre-commit hook and report global chaining.
hooks pre-commit  Run Biome's lint and format checks on the staged content of the staged files.

--config <file>  Config file; its directory is the repository root. Without this option, uses ./quality.config.ts when present, otherwise defaults.
--against <ref>  The branch the work merges into, whose merge base prune follows moves from. Defaults to origin/HEAD, then origin/main, then origin/master.
--fast           Run only the fast rules, even in CI.
--full           Run every rule, deep rules included.
--coverage      Collect V8 coverage and JUnit from ci's single test run into coverage/, including failed tests.
Exit codes: 0 passed, 1 failed the gate, 2 could not run.`;
