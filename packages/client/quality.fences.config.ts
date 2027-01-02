import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anything, external, files, folders, modules, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

const signIn = files("packages/client/src/adapters/makeAuth.ts");
const client = folders("packages/client/src");
const identity = [
	folders("packages/identity/src/client"),
	files(
		"packages/identity/src/PermissionSession.ts",
		"packages/identity/src/accountPreferenceHeaders.ts",
		"packages/identity/src/authRefusal.ts",
		"packages/identity/src/mailedCode.ts",
		"packages/identity/src/signInOffers.ts",
		"packages/identity/src/signInOnPhone.ts",
		"packages/identity/src/identity.ts",
		"packages/identity/src/middleware.ts",
		"packages/identity/src/permissionMiddleware.ts",
	),
] as const;

export default [
	fence("client-knows-no-react")
		.because("React and Effect UI both stand on this package, and an app without Better Auth must load all of it but the sign-in.")
		.from(client.except(signIn))
		.mayNotReach(anything.except(client, ...identity, packages("access", "changes", "contract", "errors", "icon", "kit"), modules("effect")))
		.demonstratedBy({
			illegal: ["packages/client/src/authSession.ts", external("react")],
			legal: ["packages/client/src/authSession.ts", external("effect")],
		}),
	fence("better-auth-only-for-the-sign-in")
		.because("Better Auth is an optional peer, so an app without it must load every other file.")
		.from(signIn)
		.mayNotReach(anything.except(client, ...identity, packages("access", "changes", "contract", "errors"), modules("better-auth", "effect")))
		.demonstratedBy({
			illegal: ["packages/client/src/adapters/makeAuth.ts", external("vitest")],
			legal: ["packages/client/src/adapters/makeAuth.ts", external("better-auth/client")],
		}),
];
