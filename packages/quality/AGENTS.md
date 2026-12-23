# @shivaedev/quality

You are changing the package that lets a repository adopt a sensible quality policy without designing one. Choosing rules, debating warning levels and maintaining copied tool configs is work repositories should not have to repeat. Quality owns those choices and supplies one opinionated gate, shared tooling and guidance an agent can act on. A consuming repository adopts the whole policy; it describes its files and architecture, not which standards it wants to follow.

Read the [README](./README.md) for use.

## Which way to lean

1. **Own the policy here; keep adoption simple.** Quality decides which checks run and their sensible defaults. An enabled check requires a repair for uncovered findings. Do not introduce consumer warning levels, rule switches or competing opt-in policies. Internal rule and fix exceptions need a reason. Prefer a better shared default to another repository knob. Add a new input only when a check needs a fact about the repository, never because somebody prefers another rule or threshold.
2. **An uncovered problem stays visible.** The baseline records existing debt while checks remain strict; a permitted permanent exception needs a reason and must still apply. Use these records for adoption, rather than downgrading or disabling a check. A broken config, unreadable policy or empty import graph must not pass quietly.
3. **Leave the author's judgement intact.** A finding explains the repair. Do not automatically rename a public symbol or reorder code whose order the author owns. Unsafe fixes need review; a successful fix command does not prove unchanged behavior.
4. **Keep one gate and native tools.** Rules reuse the inventory, import graph, report and debt handling. Biome, TypeScript, Vitest, Standard Schema and Effect stay visible at their boundaries instead of gaining parallel implementations.
5. **Prove the boundary being claimed.** Use seeded repositories and real commands for CLI, git and tool behavior. A syntax check or example does not prove an application's runtime behavior.

Quality leaves out a warning mode, a menu of rules or competing policies, and a config that a repository has to write before it can start. It does not replace TypeScript, Biome, Vitest or Git, it owns no runtime job of an application, and it never approves debt or an exception itself: a reviewer does.

Repository facts describe source locations, non-Effect subsystems and import boundaries; a conventional `package.json` script writes generated files before a run. They do not give each repository ownership of Quality's standards. The `effect/boundary` and `effect/service-parameters` rules enforce the Effect policy (adapters/ holds only what Quality forbids elsewhere because a library requires it, test-support/ holds kits, and exported functions read services from the environment) and permit no config exceptions or inline suppressions; the baseline records existing debt. A repository declares deliberately non-Effect subsystems with `nonEffectFolders`; every Effect-style rule is off there, and every other rule stays on. Importers remain Effect code. Define a new rule's scope, accepted and rejected cases and repair message before enforcing it.

A Biome plugin starts from one kind of node, such as `JsCallExpression(callee=$callee) as $match`, and looks at the callee's text before anything else, because Biome tries the root pattern on every node of every file. Group the alternatives of its regexes, as in `(?:is|make)`: GritQL anchors an ungrouped list only at its two ends, so a word in the middle matches inside other names.
