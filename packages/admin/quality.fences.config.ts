import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anyOf, anything, external, files, folders, modules, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

const server = folders("packages/admin/src/server", "packages/admin/src/test-support");
const client = folders("packages/admin/src/client");
const definedModules = files(
	"packages/admin/src/Errors.ts",
	"packages/admin/src/Jobs.ts",
	"packages/admin/src/Overview.ts",
	"packages/admin/src/Users.ts",
);
const browser = folders("packages/admin/src").except(server, client, definedModules);
const identityDeclarations = anyOf(
	folders("packages/identity/src/generated"),
	files(
		"packages/identity/src/PermissionSession.ts",
		"packages/identity/src/identity.ts",
		"packages/identity/src/middleware.ts",
		"packages/identity/src/permissionMiddleware.ts",
		"packages/identity/src/roles.ts",
		"packages/identity/src/users.ts",
		"packages/identity/src/signedInSessions.ts",
	),
);

export default [
	fence("admin-declarations-stay-browser-safe")
		.because("Admin pages and their registry are shared with browser views; handler registration stays on the server.")
		.from(browser)
		.mayNotReach(
			anything.except(
				files(
					"packages/changes/src/compositeKeys.ts",
					"packages/changes/src/keys.ts",
					"packages/changes/src/readRecorder.ts",
					"packages/jobs/src/JobFailure.ts",
					"packages/jobs/src/display.ts",
				),
				browser,
				packages("access"),
				packages("contract", "errors"),
				identityDeclarations,
				modules("effect"),
			),
		)
		.demonstratedBy({
			illegal: ["packages/admin/src/page.ts", external("node:fs")],
			legal: ["packages/admin/src/jobs/schemas.ts", "packages/jobs/src/JobFailure.ts"],
		}),
	fence("admin-views-stay-browser-safe")
		.because("The views reach browser declarations and what draws them; authentication storage stays on the server.")
		.from(client)
		.mayNotReach(
			anything.except(
				folders("packages/identity/src/client"),
				files(
					"packages/changes/src/compositeKeys.ts",
					"packages/changes/src/keys.ts",
					"packages/changes/src/readRecorder.ts",
					"packages/changes/src/syncToken.ts",
					"packages/jobs/src/JobFailure.ts",
					"packages/jobs/src/display.ts",
					"packages/identity/src/authRefusal.ts",
					"packages/identity/src/mailedCode.ts",
					"packages/identity/src/signInOffers.ts",
				),
				client,
				browser,
				packages("access"),
				packages("chart", "client", "react", "form", "contract", "errors", "icon", "kit", "table"),
				identityDeclarations,
				modules("effect", "react", "react-dom", "@effect/atom-react", "@tanstack/react-router"),
			),
		)
		.demonstratedBy({
			illegal: ["packages/admin/src/client/UsersView.tsx", external("node:fs")],
			legal: ["packages/admin/src/client/UsersView.tsx", external("react")],
		}),
];
