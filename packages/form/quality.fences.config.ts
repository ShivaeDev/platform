import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anything, external, files, folders, modules, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

const browserCode = folders("packages/form/src");
const browserErrors = files(
	"packages/errors/src/maskPostgresValues.ts",
	"packages/errors/src/privateKeyBlocks.ts",
	"packages/errors/src/rejectedField.ts",
	"packages/errors/src/sensitive.ts",
	"packages/errors/src/sensitiveAssignmentValues.ts",
);

export default [
	fence("form-never-imports-server")
		.because("Browser packages ship to browsers and reach only browser-safe code.")
		.from(browserCode)
		.mayNotReach(anything.except(browserCode, browserErrors, packages("client"), modules("effect", "@effect/atom-react", "react")))
		.demonstratedBy({
			illegal: ["packages/form/src/form.ts", external("@effect/sql-pg")],
			legal: ["packages/form/src/form.ts", "packages/errors/src/rejectedField.ts"],
		}),
];
