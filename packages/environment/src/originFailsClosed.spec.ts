import { expect } from "vitest";
import { applicationPublicUrl, environment, processNodeEnvironment } from "#test/environment.ts";

environment.it(
	"a deployment without PUBLIC_URL is refused with a configuration error naming PUBLIC_URL",
	[processNodeEnvironment(undefined), applicationPublicUrl(undefined)],
	function* ({ publicOriginRead }) {
		expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Refused", message: expect.stringContaining("PUBLIC_URL") });
	},
);

environment.it(
	"a development process without PUBLIC_URL defaults to the Vite development origin, marked as not configured",
	[processNodeEnvironment("development"), applicationPublicUrl(undefined)],
	function* ({ publicOriginRead }) {
		expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Read", configured: false, origin: "http://127.0.0.1:5173" });
	},
);

environment.it(
	"a process with NODE_ENV=production reads PUBLIC_URL=https://app.example/app/ as its configured origin https://app.example",
	[processNodeEnvironment("production"), applicationPublicUrl("https://app.example/app/")],
	function* ({ publicOriginRead }) {
		expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Read", configured: true, origin: "https://app.example" });
	},
);

environment.it(
	"a development process with PUBLIC_URL that is not a URL is refused instead of defaulted",
	[processNodeEnvironment("development"), applicationPublicUrl("app.example")],
	function* ({ publicOriginRead }) {
		expect(yield* publicOriginRead()).toStrictEqual({ _tag: "Refused", message: expect.stringContaining("PUBLIC_URL") });
	},
);
