import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { namingRepairs } from "#test/namingRepairs.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

const QUERY = 'import { query } from "@shivaedev/contract/operation.ts";\n';

// The package runs script/seed-data.ts through a script and src/tool-cli.ts, built to dist/tool-cli.js, as its bin.
const APP = {
	content: JSON.stringify({ bin: { tool: "dist/tool-cli.js" }, name: "@demo/app", scripts: { seed: "node script/seed-data.ts" } }),
	path: "packages/app/package.json",
};

const NAMED = {
	".railway/railway.ts": "export default function infrastructure() {}",
	"apps/web/.railway/railway.ts": "export default function infrastructure() {}",
	"packages/app/script/seed-data.ts": "export function seed() {}",
	"packages/app/src/available.ts": "export const MAX_ITEMS = 10; export function available() { return MAX_ITEMS; }",
	"packages/app/src/client/useClient.ts": "export function useClient() {}",
	"packages/app/src/env.d.ts": "export interface Bindings {}",
	"packages/app/src/game/plan/commitAndStart.ts": "export function commitPlanAndStart() {}",
	"packages/app/src/helpers.ts": "export const MAX_ITEMS = 10; export function list() {} export function count() {}",
	"packages/app/src/ItemPanel.tsx": "export default function ItemPanel() {}",
	"packages/app/src/item/Panel.tsx": "export function ItemPanel() {} export interface ItemPanelProps {}",
	"packages/app/src/modules/create-requests/server/Create.ts":
		'import { command } from "@shivaedev/contract/operation.ts"; export const Create = command("create", {});',
	"packages/app/src/modules/inbox/client/admin/inboxRoutes.ts": "export const inboxRoutes = () => [];",
	"packages/app/src/modules/inbox/client/admin/routes.ts": "export const inboxRoutes = () => [];",
	"packages/app/src/modules/inbox/server/admin/handlers.ts": "export const adminHandlers = () => ({});",
	"packages/app/src/modules/notes/client/module.tsx":
		'import { clientModule } from "@shivaedev/react/client/module.ts"; export const notesModule = clientModule({}, () => ({}));',
	"packages/app/src/modules/notes/Notes.ts": "export class Notes {}",
	"packages/app/src/modules/reading-lists/ReadingLists.ts": "export class ReadingLists {}",
	"packages/app/src/modules/reading-lists/server/List.ts": `${QUERY.replace("query", "query as defineQuery")}export const List = defineQuery("list", {});`,
	"packages/app/src/modules/tags/client/module.tsx":
		'import * as Client from "@shivaedev/react/client/module.ts"; export const tagsModule = Client.clientModule({}, () => ({}));',
	"packages/app/src/Order.ts": "export interface Order {}",
	"packages/app/src/OrderStore.ts": "export default class OrderStore {}",
	"packages/app/src/open.ts": 'function connect() {} export { connect as open }; export * from "remote"; export { Remote } from "remote";',
	"packages/app/src/other.test.ts": "export function helper() {}",
	"packages/app/src/routers/items/Create.ts": "export class CreateItemRouter {}",
	"packages/app/src/routers/items/list.ts": "export function listItems() {}",
	"packages/app/src/Store.ts": "class Store {} export type { Store };",
	"packages/app/src/setupMocks.ts": "export default function () {}",
	"packages/app/src/setupTests.ts": "import 'x';",
	"packages/app/src/spaces/client/Create.tsx": "export function CreateSpace() {}",
	"packages/app/src/tool-cli.ts": "export function run() {}",
	"packages/app/src/top-nav/DesktopGroup.tsx": "export function DesktopNavGroup() {}",
	"packages/app/vitest.config.ts": "export default {};",
};

const MISNAMED = {
	".railway/helpers.ts": ["export default function infrastructure() {}", '"helpers" does not name its export infrastructure.'],
	".railway/nested/railway.ts": ["export default function railway() {}", '"railway" repeats its folder ".railway".'],
	"packages/app/src/Helpers.ts": [
		"export function list() {} export function count() {}",
		'"Helpers" exports several things, so it is a topic file named in camelCase, such as helpers.ts.',
	],
	"packages/app/src/item-panel.tsx": ["export default function ItemPanel() {}", '"item-panel" does not name its export ItemPanel.'],
	"packages/app/src/items/listItems.ts": ["export function listItems() {}", '"listItems" repeats its folder "items". Name the file list.ts.'],
	"packages/app/src/labels/phones.ts": ["export class TellPhone {}", '"phones" does not name its export TellPhone. Rename the file or the export.'],
	"packages/app/src/labels/queues.ts": ["export class SendLabel {}", '"queues" does not name its export SendLabel. Name the file Send.ts.'],
	"packages/app/src/limits.ts": [
		"export const MAX_ITEMS = 10; export function available() { return MAX_ITEMS; }",
		'"limits" does not name its export available.',
	],
	"packages/app/src/MaxItems.ts": ["const MAX_ITEMS = 10;", '"MaxItems" exports nothing'],
	"packages/app/src/modules/inbox/client/admin/wrong.ts": ["export const inboxRoutes = () => [];", '"wrong" does not name its export inboxRoutes.'],
	"packages/app/src/modules/inbox/client/inboxRoutes.ts": ["export const inboxRoutes = () => [];", '"inboxRoutes" repeats its folder "inbox".'],
	"packages/app/src/modules/inbox/server/admin/inbox/inboxRoutes.ts": [
		"export const inboxRoutes = () => [];",
		'"inboxRoutes" repeats its folder "inbox".',
	],
	"packages/app/src/modules/notes/module.ts": ["export const notesModule = () => ({});", '"module" repeats its folder "modules".'],
	"packages/app/src/modules/reading-lists/server/list.ts": [
		`${QUERY}export const List = query("list", {});`,
		'"list" does not name its export List.',
	],
	"packages/app/src/modules/reading-lists/server/listRows.ts": [
		`${QUERY}export function listRows() {}`,
		'"listRows" repeats its folder "reading-lists".',
	],
	"packages/app/src/modules/tag-lists/server/List.ts": [
		'import { query } from "#modules/tag-lists/server/query.ts"; export const List = query("list", {});',
		'"List" repeats its folder "tag-lists".',
	],
	"packages/app/src/notes/notes.ts": ["export class Notes {}", '"notes" does not name its export Notes.'],
	"packages/app/src/notes/server/ownedNote.ts": ["export function ownedNote() {}", '"ownedNote" repeats its folder "notes".'],
	"packages/app/src/other/client/admin/otherRoutes.ts": ["export const otherRoutes = () => [];", '"otherRoutes" repeats its folder "other".'],
	"packages/app/src/reading-lists/ReadingListsItems.ts": [
		"export function ReadingListsItems() {}",
		'"ReadingListsItems" repeats its folder "reading-lists".',
	],
	"packages/app/src/routers/items/list-copy.ts": ["export const itemList = () => [];", '"list-copy" does not name its export itemList.'],
	"packages/app/src/runTool.ts": [
		"#!/usr/bin/env node\nexport function run() {}",
		'"runTool" is run as a script, so it is named in kebab-case, such as build-docs.ts.',
	],
	"packages/app/src/SetupTests.ts": ["import 'x';", '"SetupTests" exports nothing, so it is named in camelCase, such as setupTests.ts.'],
	"packages/app/src/top-nav/GroupDesktop.tsx": ["export function DesktopNavGroup() {}", '"GroupDesktop" does not name its export DesktopNavGroup.'],
	"packages/app/src/top-nav/MobileGroup.tsx": ["export function MobileFooterGroup() {}", '"MobileGroup" does not name its export MobileFooterGroup.'],
	"src/fetch.ts": [
		"export function loadItem() {}",
		"\"fetch\" does not name its export loadItem. Name the file loadItem.ts. The file name and the names of its folders spell the export, in any order, and the file's first letter follows the export's case: listItems in items/ is items/list.ts, ItemPanel is ItemPanel.tsx or item/Panel.tsx.",
	],
} as const;

ruleStory.it(
	"files/named-after-export accepts files whose name and folders spell their export, script and topic files, and the files a tool, a module list or a build finds by name",
	[repositoryHas(APP, ...Object.entries(NAMED).map(([path, content]) => ({ content, path })))],
	function* ({ check }) {
		expect(yield* check(namedAfterExport)).toStrictEqual([]);
	},
);

ruleStory.it(
	"files/named-after-export reports each file that does not name its export or repeats a folder, with its repair",
	[
		repositoryHas(
			APP,
			{ content: "export function tellPhone() {}", path: "packages/app/src/labels/tellPhone.ts" },
			...Object.entries(MISNAMED).map(([path, [content]]) => ({ content, path })),
		),
	],
	function* ({ check }) {
		const findings = yield* check(namedAfterExport);

		yield* outcomes(namingRepairs(findings, MISNAMED));
	},
);
