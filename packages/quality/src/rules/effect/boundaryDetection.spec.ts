import { effectBoundary } from "#rules/effect/boundary.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { withoutMarks } from "#testing/annotatedFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const WORK = `import { execFileSync as execute, execSync, spawnSync } from "node:child_process";
import files, { readFileSync as read } from "node:fs";
import * as disk from "fs";
import * as nodeFiles from "node:fs";
import { Effect, Effect as E, Schema as S } from "effect";
import * as EffectModule from "effect/Effect";
import { runSync as run } from "effect/Effect";
import { guard as check } from "../guard.ts";

const { readFileSync: readText } = nodeFiles;
const start = E.runSync; // reported: effect.Effect.runSync outside an entry point
function fail() {
	throw new Error("missing"); // reported: throw statement
}

export const texts = [
	read("file", "utf8"), // reported: synchronous IO (node:fs.readFileSync)
	files["readFileSync"]("file", "utf8"), // reported: synchronous IO (node:fs.readFileSync)
	disk.existsSync("file"), // reported: synchronous IO (fs.existsSync)
	readText("file", "utf8"), // reported: synchronous IO (node:fs.readFileSync)
	execute("git"), // reported: synchronous IO (node:child_process.execFileSync)
	execSync("git"), // reported: synchronous IO (node:child_process.execSync)
	spawnSync("git"), // reported: synchronous IO (node:child_process.spawnSync)
];
export const results = [
	E.runSync(work), // reported: effect.Effect.runSync outside an entry point
	E.runPromise(work), // reported: effect.Effect.runPromise outside an entry point
	E.runFork(work), // reported: effect.Effect.runFork outside an entry point
	E.runPromiseWith(work), // reported: effect.Effect.runPromiseWith outside an entry point
	work.pipe(EffectModule.runSync), // reported: effect/Effect.runSync outside an entry point
	work.pipe(run), // reported: effect/Effect.runSync outside an entry point
	start(work), // reported: effect.Effect.runSync outside an entry point
];
export const reads = [
	Effect.sync(() => JSON.parse(input)), // reported: Effect.sync with a throwing body
	Effect.sync(() => S.decodeUnknownSync(schema)(input)), // reported: Effect.sync with a throwing body
	Effect.sync(decodeURIComponent), // reported: Effect.sync with a throwing body
	Effect.sync(() => fail()), // reported: Effect.sync with a throwing body // reported: throwing helper call (fail)
];

check(input); // reported: throwing helper call (check)
check(input); // reported: throwing helper call (check)
export const tried = [
	Effect.try(() => fail()),
	E.try({ catch: String, try: () => check(input) }),
	E.try({ catch: () => fail(), try: () => 1 }), // reported: throwing helper call (fail)
	E.try({ catch: String, try: () => read("file", "utf8") }), // reported: synchronous IO (node:fs.readFileSync)
	disk.try(() => fail()), // reported: throwing helper call (fail)
];

type Load = () => Promise<string>;
export const awaited = (promised: Promise<string>) => promised; // reported: Promise-typed parameter (promised)
export const loaded = (load: Load | undefined) => load; // reported: Promise-typed parameter (load)
export const later = async () => 1; // reported: async arrow
export class Runner {
	async run() { // reported: async method
		return 1;
	}
}
export async function finish(promised: Promise<number>) { // reported: async function // reported: Promise-typed parameter (promised)
	return await promised; // reported: await
}
export async function iterate(source: AsyncIterable<unknown>) { // reported: async function
	for await (const value of source) String(value); // reported: await
}
export async function dispose(resource: AsyncDisposable) { // reported: async function
	await using current = resource; // reported: await
	return current;
}
export const pending = new Promise((resolve) => resolve(1)); // reported: new Promise(...)
export const chained = Promise.resolve(1).then(String); // reported: .then(...)
export const chainedByKey = Promise.resolve(1)["then"](String); // reported: .then(...)
export function attempt() {
	try { // reported: Uses try statement. Model the work with Effect; fail with a tagged error (or Effect.die for a defect). When a library forces it, move that code into a module under adapters/ that returns an Effect.
		return 1;
	} finally {
		String(2);
	}
}
`;

const EXEMPT = withoutMarks({ work: WORK })[0]?.content ?? "";

const GO_HOME = `import { redirect } from "router";

export function goHome() {
	throw redirect({ to: "/" });
}
`;

const RUNNER = `import { Effect } from "effect";

export const result = Effect.runSync(work);
`;

const SHOP = {
	"src/adapters/navigation.ts": GO_HOME,
	"src/adapters/work.ts": EXEMPT,
	"src/cli.ts": RUNNER,
	"src/client/entry.tsx": RUNNER,
	"src/client/main.tsx": RUNNER,
	"src/guard.ts": `export function guard(value: unknown): void;
export function guard(value: unknown) {
	if (!value) throw new Error("missing"); // reported: throw statement
}
`,
	"src/main.ts": RUNNER,
	"src/nested/adapters/navigation.ts": GO_HOME,
	"src/orders/work.spec.ts": "export const later = async () => 1; // reported: async arrow\n",
	"src/orders/work.ts": WORK,
	"src/pure.ts": `import { Effect } from "effect";

const fs = { readFileSync: () => "pure" };
function deferred() {
	return () => {
		throw new Error("later"); // reported: throw statement
	};
}
export const read = Effect.sync(() => fs.readFileSync());
export const later = Effect.sync(deferred);
`,
	"src/pure.unit.test.ts": RUNNER,
	"src/route.ts": `import { goHome } from "./adapters/navigation.ts";
import { goHome as nested } from "./nested/adapters/navigation.ts";
import { goHome as router } from "./router-adapters/navigation.ts";
import { goHome as fake } from "./test-support/navigation.ts";

goHome();
nested();
router(); // reported: throwing helper call (router)
fake(); // reported: throwing helper call (fake)
`,
	"src/router-adapters/navigation.ts": GO_HOME.replace(");\n}", "); // reported: throw statement\n}"),
	"src/test-support/navigation.ts": GO_HOME,
	"src/tool-cli.ts": RUNNER,
	"tool.config.ts": RUNNER,
	"tooling/nested/test-support/later.ts": "export const later = async () => 1;\n",
};

ruleStory.it(
	"effect/boundary reports Promise code, throws, synchronous IO and runners in core code and specs, each call on its own, and leaves adapters/, test-support/, entry files and pure callbacks alone",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(effectBoundary);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
