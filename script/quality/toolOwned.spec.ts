import { expect } from "vitest";
import { namedAfterExport } from "@shivaedev/quality/rules/files/namedAfterExport.ts";
import { otherNames } from "@shivaedev/quality/rules/files/otherNames.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

ruleKit.it(
	"tool configs and declaration files keep the names their tools fix",
	[
		repositoryHas(
			{ content: "export default function configure() {}\n", path: "vitest.config.ts" },
			{ content: "export interface Bindings {}\n", path: "src/env.d.ts" },
			{ content: "export function loadItem() {}\n", path: "src/fetch.ts" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(namedAfterExport);
		expect(findings.map((finding) => finding.file)).toStrictEqual(["src/fetch.ts"]);
	},
);

ruleKit.it(
	"tool config assets keep the names their tools fix",
	[
		repositoryHas(
			{ content: "{}\n", path: "tsconfig.Build.json" },
			{ content: "{}\n", path: ".toolrc.json" },
			{ content: "{}\n", path: "assets/ToolData.json" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(otherNames);
		expect(findings.map((finding) => finding.file)).toStrictEqual(["assets/ToolData.json"]);
	},
);
