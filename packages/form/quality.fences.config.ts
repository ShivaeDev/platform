import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anything, external, files, folders, modules, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

const browserCode = folders("packages/form/src");
const identity = files(
	"packages/identity/src/PermissionSession.ts",
	"packages/identity/src/authRefusal.ts",
	"packages/identity/src/mailedCode.ts",
	"packages/identity/src/signInOffers.ts",
	"packages/identity/src/identity.ts",
	"packages/identity/src/middleware.ts",
	"packages/identity/src/permissionMiddleware.ts",
);

export default [
	fence("form-never-imports-server")
		.because("Browser packages ship to browsers and reach only browser-safe code.")
		.from(browserCode)
		.mayNotReach(
			anything.except(
				browserCode,
				folders("packages/identity/src/client"),
				identity,
				packages("access", "changes", "client", "contract", "errors", "icon", "kit", "table"),
				modules("effect", "@effect/atom-react", "react"),
			),
		)
		.demonstratedBy({
			illegal: ["packages/form/src/form.ts", external("@effect/sql-pg")],
			legal: ["packages/form/src/form.ts", "packages/errors/src/rejectedField.ts"],
		}),
];
