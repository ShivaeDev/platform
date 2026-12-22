import { expect } from "vitest";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";
import { unitModuleState } from "#quality/unitModuleState.ts";

const COUNTER = "let count = 0;\nexport function next() {\n\tcount += 1;\n\treturn count;\n}\n";
const USES_COUNTER = 'import { next } from "./counter.ts";\nnext();\n';

const STATE = `let count = 0; // reported
const seen: string[] = []; // reported
const known = new Map<string, number>(); // reported
const ticks = { count: 0 }; // reported
const settings = {}; // reported
export const routes: string[] = []; // reported
export const names = ["orders"];
const NAMES = new Set(names);
const sizes = new WeakMap<object, number>();
export function changes(run: object) {
	count += 1;
	seen.push("a");
	known.set("a", 1);
	ticks.count++;
	Object.assign(settings, { strict: true });
	sizes.set(run, 1);
	const items: string[] = [];
	items.push("a");
	let own = 0;
	own += 1;
	return [NAMES.has("a"), items, own];
}
`;

ruleKit.it(
	"module-level state in any module that Quality's unit specs load into their shared worker is reported, with the name that changes",
	[
		repositoryHas(
			{
				content:
					'import type { Shape } from "./shape.ts";\nimport { kit } from "./test-support/kit.ts";\nimport { register } from "./test-support/routes.ts";\nlet story: Shape = 0;\nstory += 1;\nkit(register);\n',
				path: "packages/quality/src/orders.spec.ts",
			},
			{ content: "export let current = 0;\nexport type Shape = number;\n", path: "packages/quality/src/shape.ts" },
			{ content: STATE, path: "packages/quality/src/state.ts" },
			{ content: 'export { kit } from "../../../story/src/kit.ts";\n', path: "packages/quality/src/test-support/kit.ts" },
			{
				content:
					'import { changes, names, routes as known } from "../state.ts";\nexport function register(route: string) {\n\tchanges(known);\n\tknown.push(route, ...names);\n}\n',
				path: "packages/quality/src/test-support/routes.ts",
			},
			{
				content: "export function kit(value: unknown) {\n\tfirst = value;\n}\nlet [, first] = [undefined as unknown, undefined as unknown];\n",
				path: "packages/story/src/kit.ts",
			},
			{ content: USES_COUNTER, path: "packages/quality/src/orders.heavy.spec.ts" },
			{ content: COUNTER, path: "packages/quality/src/counter.ts" },
			{ content: USES_COUNTER, path: "packages/orders/src/orders.spec.ts" },
			{ content: COUNTER, path: "packages/orders/src/counter.ts" },
		),
	],
	function* ({ check }) {
		const lines = STATE.split("\n").flatMap((text, index) => (text.endsWith("// reported") ? [index + 1] : []));
		const names = ["count", "seen", "known", "ticks", "settings", "routes"];

		expect((yield* check(unitModuleState)).map(({ file, line, message }) => `${file}:${line} ${message.split("`")[1]}`)).toStrictEqual([
			...lines.map((line, index) => `packages/quality/src/state.ts:${line} ${names[index]}`),
			"packages/story/src/kit.ts:4 first",
		]);
	},
);
