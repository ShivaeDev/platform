import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { loansApplication } from "#test/generatorGivens.ts";
import { adminModule, adminPage } from "#test/loansProject.ts";
import { project } from "#test/project.ts";

const PAGE = "src/modules/loans/client/admin/LoansPage.ts";
const MODULE = "src/modules/loans/admin/Loans.ts";
const REGISTRATION = "src/modules/loans/server/registration.ts";
const WHO = 'title: "Loans", who: ReadLoans';

// What an author wrote for the admin area, and what generate says about it.
const MISTAKES = [
	[
		PAGE,
		adminPage("LoansPage", "/admin/jobs", WHO),
		"LoansPage stands at the address of a ready page; give it another address, or who: ReadJobs to take its place",
	],
	[
		PAGE,
		adminPage("LoansPage", "/admin/loans", 'title: "Loans", who: "signedIn"'),
		"LoansPage is an admin page; say which permission opens it, such as who: ReadStatistics",
	],
	[
		PAGE,
		adminPage("LoansPage", "/admin/loans", "title: () => name, who: ReadLoans"),
		'LoansPage stands in the admin menu by its title; write it as text, such as title: "Statistics"',
	],
	[
		PAGE,
		adminPage("AdminJobsPage", "/admin/loans", WHO),
		"AdminJobsPage has the name of the ready page at /admin/jobs; give it another name, or that address to take its place",
	],
	[
		PAGE,
		adminPage("LoansPage", "/admin", WHO),
		"LoansPage stands where /admin leads each person to the first page they may open; give it a name and an address of its own, such as /admin/statistics",
	],
	[
		PAGE,
		adminPage("LoansPage", "/admin/loans", 'title: "", who: ReadLoans'),
		'LoansPage stands in the admin menu by its title; write it as text, such as title: "Statistics"',
	],
	[
		MODULE,
		adminModule("Loans", "admin.loans", ""),
		"Loans is an admin module; say who may call it, such as middleware: permissionMiddleware(ReadStatistics)",
	],
	[
		MODULE,
		adminModule("Loans", "admin.loans", "middleware: AuthenticatedUser, "),
		"Loans is an admin module; say who may call it, such as middleware: permissionMiddleware(ReadStatistics)",
	],
	[
		MODULE,
		adminModule("Loans", "admin.jobs"),
		"Loans has the name of the module behind a ready admin page, admin.jobs; give it another, such as admin.invites",
	],
	[
		REGISTRATION,
		'import type { AppModule } from "@shivaedev/server/AppModule.ts";\nimport { Loans } from "#modules/loans/admin/Loans.ts";\n\nexport const loans = { admin: [Loans] } satisfies AppModule;\n',
		"loans names Loans, which is served because its file exports it; take Loans out, and delete a registration that holds nothing else",
	],
] as const;

project.it(
	"an app whose accounts have roles gets the ready admin pages beside its own, and a page of its own with the same permission at the address of a ready one takes its place",
	[loansApplication],
	function* ({ generatedFile, generates, writes }) {
		yield* generates();
		yield* outcomes([
			["the server's list", () => generatedFile("src/generated/server/modules.ts"), expect.stringContaining("modules = [\n\t{ module: Loans },\n]")],
			[
				"the contracts",
				() => generatedFile("src/generated/client/contracts.ts"),
				expect.stringContaining("contracts = {\n\t...adminContracts,\n\tadminLoans: Loans,\n}"),
			],
			["the pages", () => generatedFile("src/generated/client/pages.ts"), expect.stringContaining("pages = withAdmin({\n\tLoansPage:")],
		]);

		yield* writes({ [PAGE]: adminPage("LoanJobsPage", "/admin/jobs", 'title: "Jobs", who: ReadJobs') });
		yield* generates();
		expect(yield* generatedFile("src/generated/client/routes.ts")).toMatch(/\.\.\.adminRoutes,\n\tLoanJobsPage: .+\n\tAdminJobsPage: /u);
	},
);

project.it(
	"generate says at which file an admin page or module cannot stand as it is, and how to repair it",
	[loansApplication],
	function* ({ generates, writes }) {
		for (const [file, text, refusal] of MISTAKES) {
			yield* writes({ [MODULE]: adminModule("Loans", "admin.loans"), [PAGE]: adminPage("LoansPage", "/admin/loans", WHO), [file]: text });
			expect((yield* generates()).problems).toContain(`${file}: ${refusal}`);
		}

		yield* writes({
			[MODULE]: adminModule("Loans", "admin.loans"),
			[PAGE]: adminPage("LoansPage", "/admin/loans", WHO),
			"src/modules/loans/admin/Late.ts": adminModule("Late", "admin.loans"),
			"src/modules/loans/client/admin/LatePage.ts": adminPage("LatePage", "/admin/loans", WHO),
		});
		expect((yield* generates()).problems).toStrictEqual(
			expect.arrayContaining([
				`LatePage (src/modules/loans/client/admin/LatePage.ts) and LoansPage (${PAGE}) have the same address /admin/loans; change one`,
				`Late (src/modules/loans/admin/Late.ts) and Loans (${MODULE}) are both api.adminLoans in the browser; give one another name`,
			]),
		);

		yield* writes({ "src/roles.ts": "export const roles = [];\n" });
		expect((yield* generates()).problems).toContain(
			`${PAGE}: LoansPage is an admin page, and nobody can open one until accounts have roles; list yours with roleSet from @shivaedev/access/roleSet.ts, or give it another address`,
		);
	},
);
