// A page that no address leads to as it is written, with what generate says about it.
export const PAGE_MISTAKES = [
	[
		"src/pages/client/AddressPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const AddressPage = page("/days?day=today", { title: "T", who: "signedIn" });`,
		'AddressPage has an address that nobody can go to; write page("/days", { search: { … } }): what follows ? or # is no part of a page\'s address',
	],
	[
		"src/pages/client/DashedPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const DashedPage = page("/books/:book-id", { title: "T", who: "signedIn" });`,
		"DashedPage has an address that nobody can go to; call :book-id :bookId: a parameter has the name of a variable",
	],
	[
		"src/pages/client/DefaultPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport default page("/default", { title: "T", who: "signedIn" });`,
		"A page is exported as the default, and links go by its name; write `export const NotesPage = page(…)` with a name of its own",
	],
	[
		"src/pages/client/NestedPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const pages = { NestedPage: page("/nested", { title: "T", who: "signedIn" }) };`,
		'page("/nested", …) stands inside of something else, where no address leads to it; write export const … = page("/nested", { … }) and nothing around it',
	],
	[
		"src/pages/client/OwnSchemaPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nfunction id() {}\nexport const OwnSchemaPage = page("/own/:id", { params: { id: id() }, title: "T", who: "signedIn" });`,
		"params of OwnSchemaPage uses id of the same file; move id to a file of its own, such as the module's model.ts, and import it",
	],
	[
		"src/pages/client/RestPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const RestPage = page("/files/*/open", { title: "T", who: "signedIn" });`,
		"RestPage has an address that nobody can go to; let * be the whole last part, such as /files/*",
	],
	[
		"src/pages/client/SlashPage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const SlashPage = page("/books/", { title: "T", who: "signedIn" });`,
		'SlashPage has an address that nobody can go to; write page("/books"): each / stands between two parts',
	],
	[
		"src/pages/client/TwicePage.ts",
		`import { page } from "@shivaedev/client/ui/page.ts";\nexport const TwicePage = page("/books/:id/pages/:id", { title: "T", who: "signedIn" });`,
		"TwicePage has an address that nobody can go to; give each parameter a name of its own: :id is there twice",
	],
	[
		"src/pages/client/WholePage.ts",
		`import * as ui from "@shivaedev/client/ui/page.ts";\nexport const WholePage = ui.page("/whole", { title: "T", who: "signedIn" });`,
		'Import page by its name: write import { page } from "@shivaedev/client/ui/page.ts", which is how a page is found',
	],
] as const;
