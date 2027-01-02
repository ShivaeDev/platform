import { fence } from "@shivaedev/quality/imports/fence.ts";
import { anything, external, files, folders, modules, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

const buildTimeCode = files(
	"packages/react/src/client/prerender.ts",
	"packages/react/src/client/pageHead.ts",
	"packages/react/src/client/prerenderInvitation.ts",
	"packages/react/src/client/adapters/staticMarkup.ts",
);
// The browser code may not reach the build-time renderer, so no client bundle carries react-dom/static.
const browserCode = folders("packages/react/src").except(buildTimeCode);

export default [
	fence("react-never-imports-server")
		.because("Browser packages ship to browsers and reach only browser-safe code.")
		.from(browserCode)
		.mayNotReach(
			anything.except(
				files(
					"packages/changes/src/compositeKeys.ts",
					"packages/changes/src/keys.ts",
					"packages/changes/src/readRecorder.ts",
					"packages/changes/src/syncToken.ts",
					"packages/identity/src/client/SessionMemory.ts",
					"packages/identity/src/client/adapters/browserSessionMemory.ts",
					"packages/identity/src/identity.ts",
					"packages/identity/src/middleware.ts",
					"packages/identity/src/PermissionSession.ts",
					"packages/identity/src/mailedCode.ts",
					"packages/identity/src/signInOffers.ts",
				),
				browserCode,
				folders("packages/identity/src/generated"),
				packages("access", "client", "contract", "errors", "form", "kit"),
				modules("effect", "@effect/atom-react", "@tanstack/react-router", "react", "react-dom"),
			),
		)
		.demonstratedBy({
			illegal: ["packages/react/src/client/resultState.ts", external("vitest")],
			legal: ["packages/react/src/client/resultState.ts", external("effect")],
		}),
	fence("react-dom-only-for-the-page-root-and-the-notice-corner")
		.because("Browser code needs react-dom only to start the page and to show notices outside its root; rendering belongs to the build.")
		.from(browserCode.except(files("packages/react/src/client/NoticeCorner.ts", "packages/react/src/client/start.ts")))
		.mayNotImport(modules("react-dom"))
		.demonstratedBy({
			illegal: ["packages/react/src/client/notices.ts", external("react-dom/server")],
			legal: ["packages/react/src/client/NoticeCorner.ts", external("react-dom")],
		}),
	fence("react-prerender-renders-with-react-dom")
		.because("Build-time rendering reaches the browser code it renders and react-dom's renderers, nothing on the server.")
		.from(buildTimeCode)
		.mayNotReach(
			anything.except(
				buildTimeCode,
				browserCode,
				files(
					"packages/changes/src/compositeKeys.ts",
					"packages/changes/src/keys.ts",
					"packages/changes/src/readRecorder.ts",
					"packages/changes/src/syncToken.ts",
					"packages/identity/src/client/SessionMemory.ts",
					"packages/identity/src/client/adapters/browserSessionMemory.ts",
					"packages/identity/src/identity.ts",
					"packages/identity/src/middleware.ts",
					"packages/identity/src/PermissionSession.ts",
					"packages/identity/src/mailedCode.ts",
					"packages/identity/src/signInOffers.ts",
				),
				folders("packages/identity/src/generated"),
				packages("access", "client", "contract", "errors", "form", "kit"),
				modules("effect", "@effect/atom-react", "@tanstack/react-router", "react", "react-dom"),
			),
		)
		.demonstratedBy({
			illegal: ["packages/react/src/client/prerender.ts", external("vitest")],
			legal: ["packages/react/src/client/prerender.ts", external("react-dom/static")],
		}),
];
