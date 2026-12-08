import { expect } from "vitest";
import { applicationPublicUrl, environment, processNodeEnvironment } from "#test/environment.ts";

for (const nodeEnvironment of [undefined, "production", "staging"]) {
	environment.it(
		`a deployment with ${nodeEnvironment === undefined ? "no NODE_ENV" : `NODE_ENV=${nodeEnvironment}`} and no PUBLIC_URL is refused with a configuration error naming PUBLIC_URL`,
		[processNodeEnvironment(nodeEnvironment), applicationPublicUrl(undefined)],
		function* ({ publicOriginRead }) {
			expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Refused", message: expect.stringContaining("PUBLIC_URL") });
		},
	);
}

for (const nodeEnvironment of ["development", "test"]) {
	environment.it(
		`a process with NODE_ENV=${nodeEnvironment} and no PUBLIC_URL defaults to the Vite development origin, marked as not configured`,
		[processNodeEnvironment(nodeEnvironment), applicationPublicUrl(undefined)],
		function* ({ publicOriginRead }) {
			expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Read", configured: false, origin: "http://127.0.0.1:5173" });
		},
	);
}

for (const nodeEnvironment of ["production", "development"]) {
	environment.it(
		`a process with NODE_ENV=${nodeEnvironment} reads PUBLIC_URL=https://app.example/app/ as its configured origin https://app.example`,
		[processNodeEnvironment(nodeEnvironment), applicationPublicUrl("https://app.example/app/")],
		function* ({ publicOriginRead }) {
			expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Read", configured: true, origin: "https://app.example" });
		},
	);
}

environment.it(
	"a development process with PUBLIC_URL that is not a URL is refused instead of defaulted",
	[processNodeEnvironment("development"), applicationPublicUrl("app.example")],
	function* ({ publicOriginRead }) {
		expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Refused", message: expect.stringContaining("PUBLIC_URL") });
	},
);
