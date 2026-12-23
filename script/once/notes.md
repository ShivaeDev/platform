# Rename `@typescript/native` to `typescript`

TypeScript 7 has two names in the catalog. `one-typescript.sh` removes the second one, `@typescript/native`.

## Run it

1. Make a new branch and worktree from the main commit to change, and run `pnpm install --frozen-lockfile`.
2. From the root of that worktree, run `sh <path to this folder>/one-typescript.sh`. It ends with `pnpm install --no-frozen-lockfile` and `pnpm format`. A second run changes nothing.
3. Copy `changeset.md` to `.changeset/one-typescript.md`. Do not commit this folder there.
4. `git grep '@typescript/native' -- ':!*CHANGELOG.md'` must find nothing outside the changeset.
5. Run `pnpm ready`, the tests of `quality` and `build`, and the packed checks: `pnpm build && pnpm test:package`.

An open branch runs the same script and commits before it merges main. Both sides then hold the same lines.

## Known

- On main `b790847c8` (23 December 2026): 179 files, 262 lines added, 337 removed, almost all of them imports in `quality`. No old name was left, `pnpm ready` passed, and so did all tests of `quality` (1557) and `build` (40). The packed checks did not run on that commit.
- An application does something only if it has lint rules of its own: it imports `typescript/ast` and `typescript/sync` in place of `@typescript/native/ast` and `@typescript/native/sync`, and declares `typescript` in place of `@typescript/native`.
- The changeset names `typescript` 7.1.2. Correct it if the catalog has moved.

## List the waiting versions

Save this as `waits.mjs` outside the repository and run `node --use-env-proxy waits.mjs` from a checkout. It reads `origin/main` and the npm registry. It does not cover GitHub Actions, Node or PostgreSQL.

```js
// Lists every catalog entry behind npm`s `latest`, with the hour its waiting time ends. Reads origin/main.
// Run from a checkout: node --use-env-proxy waits.mjs
import { execFileSync } from "node:child_process";
const show = (p) => execFileSync("git", ["show", `origin/main:${p}`], { encoding: "utf8" });
const parse = (t) => [...t.matchAll(/^  "?([@\w./-]+)"?: "?(?:npm:typescript@)?(\d+\.\d+\.\d+[^\s"]*)"?$/gm)].map((m) => [m[1], m[2]]);
const root = parse(show("pnpm-workspace.yaml")),
	starter = parse(show("examples/starter/pnpm-workspace.copy.yaml"));
const pm = JSON.parse(show("package.json")).packageManager.match(/pnpm@([\d.]+)/)[1];
const all = new Map([...starter, ...root, ["pnpm", pm]]);
all.delete("@typescript/native");
for (const [n, v] of starter) if (new Map(root).has(n) && new Map(root).get(n) !== v) console.log("DIFFERS", n, v);
const num = (v) => v.split(".").map(Number),
	cmp = (a, b) => {
		const [x, y] = [num(a), num(b)];
		return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
	};
const rows = [];
await Promise.all(
	[...all].map(async ([n, c]) => {
		const r = await (await fetch("https://registry.npmjs.org/" + n.replace("/", "%2f"))).json();
		if (!r.versions) return rows.push([0, n, "NO ANSWER"]);
		const latest = r["dist-tags"].latest,
			days = /^(typescript|@typescript)/.test(n) ? 2 : 7;
		const newer = Object.keys(r.versions)
			.filter((v) => /^\d+\.\d+\.\d+$/.test(v) && cmp(v, c) > 0 && cmp(v, latest) <= 0)
			.sort(cmp);
		if (!newer.length) return;
		const free = (v) => new Date(Date.parse(r.time[v]) + days * 864e5).toISOString().slice(0, 16);
		rows.push([
			free(latest),
			n,
			c,
			latest,
			newer
				.slice(-9)
				.map((v) => `${v} ${free(v)}`)
				.join(", "),
		]);
	}),
);
console.log(new Date().toISOString(), all.size, "entries");
for (const r of rows.sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1))) console.log(r.join(" | "));
```
