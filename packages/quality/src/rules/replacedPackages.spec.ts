import { expect } from "vitest";
import { manifestsReplacedPackages } from "#rules/manifestsReplacedPackages.ts";
import { application, entryPointWorkspace, HOIST_WORKSPACE, manifest, platformApp } from "#test/applicationFiles.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

const APP = "modules/app/package.json";

ruleStory.it(
	"manifests/replaced-packages reports a second state library and a second HTTP client until the application removes them",
	[
		repositoryHas(
			...entryPointWorkspace,
			HOIST_WORKSPACE,
			application(APP, {
				dependencies: { ...platformApp.dependencies, "date-fns": "4.1.0", "zustand": "5.0.8" },
				devDependencies: { ...platformApp.devDependencies, ky: "1.14.0" },
			}),
		),
	],
	function* ({ check, writes }) {
		expect(yield* check(manifestsReplacedPackages)).toStrictEqual([
			{
				file: APP,
				message: expect.stringMatching(
					/^Lists "zustand", but Platform already does its job\. .*Html\.component\. .*Then remove "zustand" from dependencies\.$/u,
				),
				subject: "zustand",
			},
			{
				file: APP,
				message: expect.stringMatching(/^Lists "ky", but Platform already does its job\. .*makeApiClient.*Then remove "ky" from devDependencies\.$/u),
				subject: "ky",
			},
		]);

		yield* writes(application(APP, platformApp));

		expect(yield* check(manifestsReplacedPackages)).toStrictEqual([]);
	},
);

ruleStory.it(
	"manifests/replaced-packages leaves a package that is no application on Platform alone",
	[
		repositoryHas(
			...entryPointWorkspace,
			HOIST_WORKSPACE,
			manifest("modules/store/package.json", { dependencies: { zustand: "5.0.8" }, name: "store" }),
		),
	],
	function* ({ check }) {
		expect(yield* check(manifestsReplacedPackages)).toStrictEqual([]);
	},
);
