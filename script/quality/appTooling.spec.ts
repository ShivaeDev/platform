import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { appTooling } from "#quality/test-support/appTooling.ts";

appTooling.it(
	"an application that takes the shared configs typechecks its React code, builds with its own Vite plugins and runs its DOM stories without the slow ones",
	[],
	function* ({ build, readBuild, runTests, typecheck }) {
		const passed = { exitCode: 0 };
		yield* outcomes([
			["types", () => typecheck(), passed],
			["build", () => build(), passed],
			["built page", () => readBuild(), expect.stringContaining("Application plugin")],
			["tests", () => runTests(), { ...passed, stdout: expect.stringContaining("runs DOM stories") }],
		]);
	},
);

appTooling.it(
	"the shared dev server hands framework routes to the backend with their original host and answers every other path with the application",
	[],
	function* ({ request, serve }) {
		yield* serve();

		yield* outcomes([
			["application shell", () => request("/"), expect.stringContaining("Application plugin")],
			["admin shell", () => request("/admin/jobs"), expect.stringContaining("Application plugin")],
			["session route", () => request("/api/auth/session"), expect.stringMatching(/^\/api\/auth\/session\|127\.0\.0\.1:\d+$/u)],
			["RPC route", () => request("/rpc"), expect.stringMatching(/^\/rpc\|127\.0\.0\.1:\d+$/u)],
		]);
	},
);
