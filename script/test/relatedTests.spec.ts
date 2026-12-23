import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changes, notesAndTheirPages } from "#test/test-support/changes.ts";

const pages = ["packages/pages/src/later.spec.ts", "packages/pages/src/list.spec.ts", "packages/pages/src/printed.spec.ts"];

changes.it(
	"a changed file runs every test that can notice it, in other packages too, and a file that no test notices is named",
	[notesAndTheirPages],
	function* ({ change }) {
		yield* outcomes([
			["a module, however a test loads it", () => change("packages/notes/src/title.ts"), { tests: pages, untested: [] }],
			["a module that no test loads", () => change("packages/pages/src/unused.ts"), { tests: [], untested: ["packages/pages/src/unused.ts"] }],
			[
				"a setup file of the package's tests",
				() => change("packages/pages/src/setup.ts"),
				{ tests: [...pages.slice(0, 2), "packages/pages/src/other.spec.ts", ...pages.slice(2)], untested: [] },
			],
			[
				"a file that tests open by its path",
				() => change("examples/starter/template.json"),
				{ tests: ["examples/starter/src/app.spec.ts", "packages/create-app/src/template.spec.ts"], untested: [] },
			],
			["the lockfile", () => change("packages/notes/src/title.ts", "pnpm-lock.yaml"), { all: "pnpm-lock.yaml changed", tests: [], untested: [] }],
		]);
	},
);

changes.it(
	"while an import leads nowhere, a change runs every test, because one that it breaks could stay unseen",
	[notesAndTheirPages],
	function* ({ change, write }) {
		yield* write("packages/pages/src/list.spec.ts", 'import "@shivaedev/notes/gone.ts";');

		yield* outcomes([
			[
				"a changed note",
				() => change("packages/notes/src/title.ts"),
				{ all: "packages/pages/src/list.spec.ts imports @shivaedev/notes/gone.ts, which leads nowhere", tests: [], untested: [] },
			],
		]);
	},
);
