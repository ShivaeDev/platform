import { expect } from "vitest";
import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

const fixture = [
	{ content: '{"name":"app","type":"module","scripts":{"benchmark":"node script/benchmark.ts"}}', path: "package.json" },
	{ content: '{"include":["script"]}', path: "tsconfig.json" },
	{
		content:
			'import { spawn } from "node:child_process"; import { join } from "node:path"; const root = process.env.CHECKOUT_ROOT ?? process.cwd(); const ENGINE_DIR = "script/perf"; spawn(process.execPath, [join(root, ENGINE_DIR, "driver.ts")]);',
		path: "script/benchmark.ts",
	},
	{ content: 'import { run } from "./helper.ts"; console.log(run); export const unusedExport = 1;', path: "script/perf/driver.ts" },
	{ content: "export const run = 1;", path: "script/perf/helper.ts" },
];

ruleStory.it("code/unused reports files reached only through a runtime-built driver path", [repositoryHas(...fixture)], function* ({ check }) {
	const result = yield* check(unusedCode);

	expect(result.map(({ file, subject }) => ({ file, subject }))).toStrictEqual([
		{ file: "script/perf/driver.ts", subject: "files:script/perf/driver.ts" },
		{ file: "script/perf/helper.ts", subject: "files:script/perf/helper.ts" },
	]);
});

ruleStory.it("code/unused accepts declared runtime-built entries", [repositoryHas(...fixture)], function* ({ check }) {
	const findings = yield* check(unusedCode, undefined, ".", ["script/perf/driver.ts"]);

	expect(findings).toStrictEqual([]);
});

ruleStory.it("code/unused rejects a declared entry pattern that matches no file and names it", [repositoryHas(...fixture)], function* ({ refusal }) {
	expect(yield* refusal(unusedCode, ["script/missing.ts"])).toContain('entries pattern "script/missing.ts" matched no files');
});
