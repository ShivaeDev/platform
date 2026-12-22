import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { generatedOnce, generator, registrationsProject } from "#test/generator.ts";
import { noServerInstalled, serverInstalledWith } from "#test/installedServers.ts";

const LIST = "src/generated/server/modules.ts";
const REMINDERS = { "src/server/reminders.ts": "export const reminders = { queues: [Reminders] };\n" };

generator.it(
	"the parts that give a registration away come from the installed @shivaedev/server, also from one that declares AppModule as an interface",
	[registrationsProject(), serverInstalledWith("an interface")],
	function* ({ generates, writes }) {
		yield* writes(REMINDERS);

		expect(yield* generates()).toStrictEqual({
			files: { [LIST]: "refused" },
			problems: [
				"src/server/reminders.ts: reminders carries queues, a part of a registration, but is not written `satisfies AppModule`, so the server's module list leaves it out; write `satisfies AppModule` after its object, with AppModule imported from @shivaedev/server/AppModule.ts, or, when it is no registration, rename its queues key or stop exporting it",
			],
			result: "failed",
		});
	},
);

generator.it(
	"an installed @shivaedev/server without an AppModule to read stops generate with a message naming that file and what the generator looked for",
	[registrationsProject(), serverInstalledWith("no AppModule")],
	function* ({ generatedFile, generates }) {
		yield* outcomes([
			[
				"generate",
				() => generates(),
				{
					files: { [LIST]: "refused" },
					problems: [
						"node_modules/@shivaedev/server/src/AppModule.ts: declares no AppModule type alias or interface with a property every form of registration may carry, so the generator cannot refuse a registration written without `satisfies AppModule`; install @shivaedev/server and @shivaedev/build from the same Platform release",
					],
					result: "failed",
				},
			],
			["the list", () => generatedFile(LIST), "missing"],
		]);
	},
);

generator.it(
	"a project without @shivaedev/server knows no registration parts, so an exported object that carries one passes generate and stays off the list",
	[registrationsProject(), noServerInstalled(), generatedOnce()],
	function* ({ generates, writes }) {
		yield* writes({ ...REMINDERS, "src/shared/labels.ts": "export const labels = { module: Labels, services: Labels.layer };\n" });

		expect(yield* generates()).toStrictEqual({ files: { [LIST]: "current" }, problems: [], result: "succeeded" });
	},
);
