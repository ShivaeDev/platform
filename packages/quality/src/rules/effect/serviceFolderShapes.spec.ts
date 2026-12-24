import { serviceFolders } from "#rules/effect/serviceFolders.ts";
import { markedLines } from "#test/markedLines.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const IMPORT = 'import { defineService as service } from "@shivaedev/service/defineService.ts";';
const MAIL = 'export const Mail = service({ id: "app/Mail" });';

const FOLDERS = [
	["types", `${IMPORT}\nexport interface MailOptions {}\nexport type Name = string;\n${MAIL}`],
	["type-export", `${IMPORT}\n${MAIL}\nexport type { Name } from "./name.ts";`],
	["inline-type-export", `${IMPORT}\n${MAIL}\nexport { type Name } from "./name.ts";`],
	["hidden", `${IMPORT} // reported\nconst Mail = service({ id: "app/Mail" });`],
	["default", `${IMPORT} // reported\nexport default service({ id: "app/Mail" });`],
	["mutable", `${IMPORT} // reported\nexport let Mail = service({ id: "app/Mail" });`],
	["unrelated", `${IMPORT} // reported\nexport const Mail = {};`],
	["additional", `${IMPORT} // reported\n${MAIL}\nexport const other = 1;`],
	["two", `${IMPORT} // reported\n${MAIL}\nconst Other = service({ id: "app/Other" });`],
	["re-export", `${IMPORT} // reported\n${MAIL}\nexport { send } from "./send.ts";`],
	["mixed-re-export", `${IMPORT} // reported\n${MAIL}\nexport { type Name, send } from "./send.ts";`],
].map(([name = "", content = ""]) => ({ content, path: `src/services/${name}/service.ts` }));

ruleStory.it(
	"effect/service-folders accepts one exported defineService const with type exports in service.ts and reports every other shape",
	[repositoryHas(...FOLDERS, { content: "export const broken = {};", path: "src/mail/service.ts" })],
	function* ({ check, locations }) {
		yield* check(serviceFolders);

		yield* assertThat(new Set(yield* locations()), (actual) => actual.toEqual(new Set(markedLines(...FOLDERS))));
	},
);

ruleStory.it(
	"effect/service-folders asks for a service.ts beside operations and declarations, a folder of its own for a second service, and nothing of test helpers under the path of a service",
	[
		repositoryHas(
			{ content: "export const send = 1;", path: "src/services/mail/send.ts" },
			{ content: "export const sentAt = 1;", path: "test-support/services/mail/sentAt.ts" },
			{ content: `${IMPORT}\n${MAIL}`, path: "src/post/Mail.ts" },
			{ content: `${IMPORT}\n${MAIL}`, path: "src/shared/service.ts" },
			{ content: `${IMPORT}\nexport const Other = service({ id: "app/Other" });`, path: "src/shared/Other.ts" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(serviceFolders);

		const missing = "Give this service folder a service.ts that exports its defineService declaration. Keep operations in focused sibling files.";
		yield* assertThat(findings, (actual) =>
			actual.toEqual([
				{
					file: "src/shared/Other.ts",
					message:
						"Give each service its own folder and move this declaration to its service.ts. Keep that service's operations in focused sibling files.",
				},
				{ file: "src/services/mail", message: missing },
				{ file: "src/post", message: missing },
			]),
		);
	},
);
