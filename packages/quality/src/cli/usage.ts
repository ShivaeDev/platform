export const USAGE = `Usage:
  quality lint [--config <file>] [--fast | --full | --rule <id>...]
  quality ci [--coverage]
  quality setup
  quality fix [--config <file>] [<path>...]
  quality baseline merge <ancestor> <current> <other>
  quality baseline write [--config <file>] [--rule <id>]...
  quality baseline prune [--config <file>]
  quality hooks pre-commit [--config <file>]

ci                Check pnpm peers and run the application scripts lint, typecheck and build together, then test. Runs every step, then prints the output of those that failed, lists them and exits 1.
setup             Install the git pre-commit hook, shared by every worktree, and the merge driver for quality-baseline.jsonl.
                  Keeps a hook that is not quality's. Does nothing in a folder without its own .git.
lint              Run the fast rules, or every rule when CI is set, CLAUDE_CODE_REMOTE is true or --full is given.
                  A fast run says how many deep rules and deep halves it skipped and sets aside the baseline entries and exceptions they own.
                  With --rule, run only the named rules, deep halves included, and print all that they accept. That is not the whole gate.
                  Exits 1 on an error-level violation, a file over its baseline, a stale exception
                  or a baseline entry for an unknown rule.
fix               Sort every package.json, apply Biome's lint fixes, unsafe ones included, its assist actions and formatting, then format again.
                  Then lint, and exit 1 for what is left.
                  With paths, touch only those files and folders, and do not lint.
baseline merge    Merge Git baseline versions into <current>: deletions win and counts take the minimum.
baseline write    Record every current finding, or only the named --rule ids, including findings in unchanged files.
                  Fix what you can first; review each case of new rules and report misreads to Platform.
baseline prune    Drop fixed debt, lower entries to what is left and carry entries to files git saw move. Never adds or raises an entry.
hooks pre-commit  Run Biome's lint and format checks on the staged content of the staged files.

--config <file>  Config file; its directory is the repository root. Without this option, uses ./quality.config.ts when present, otherwise defaults.
--fast           Run only the fast rules, even in CI.
--full           Run every rule, deep rules included.
--coverage      Collect V8 coverage and JUnit from ci's single test run into coverage/, including failed tests.
Exit codes: 0 passed, 1 failed the gate, 2 could not run.`;
