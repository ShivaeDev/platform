const MODULE = 'import { defineModule } from "@shivaedev/contract/defineModule.ts";\n';
const PAGE = 'import { page } from "@shivaedev/client/ui/page.ts";\n';
const PERMISSIONS = 'import { ReadJobs } from "@shivaedev/admin/permissions.ts";\nimport { ReadLoans } from "#modules/loans/permissions.ts";\n';

const GUARDED = "middleware: permissionMiddleware(ReadLoans), ";

export function adminModule(variable: string, name: string, middleware = GUARDED) {
	return `${MODULE}export const ${variable} = defineModule({ ${middleware}name: "${name}", operations: [], wire });\n`;
}

export function adminPage(name: string, address: string, rest: string) {
	return `${PAGE}${PERMISSIONS}export const ${name} = page("${address}", { ${rest}, view: (h) => h.p() });\n`;
}

// An app whose accounts have roles, with a module of its own for its admin area and the page that shows it.
export const LOANS_PROJECT: Readonly<Record<string, string>> = {
	"src/client/app.ts": 'import { pages } from "#generated/client/pages.ts";\n\nexport const shown = pages;\n',
	"src/modules/loans/admin/Loans.ts": adminModule("Loans", "admin.loans"),
	"src/modules/loans/client/admin/LoansPage.ts": adminPage("LoansPage", "/admin/loans", 'title: "Loans", who: ReadLoans'),
	"src/roles.ts": 'import { roleSet } from "@shivaedev/access/roleSet.ts";\n\nexport const roles = roleSet([]);\n',
	"src/server/modules.ts": 'import { modules } from "#generated/server/modules.ts";\n\nexport const served = modules;\n',
};
