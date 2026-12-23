import { postgres, type ServiceConfigInput } from "railway/iac";
import { expect, it } from "vitest";
import { webService } from "#railway/webService.ts";

it("web services carry build, start, health check, tracing, migration, draining and proxy defaults alongside application settings", () => {
	const database = postgres("database");
	const web = webService("api", {
		deploy: { limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } } },
		env: { "DATABASE_URL": database.env.DATABASE_URL },
	});

	expect(web).toMatchObject({
		build: { buildCommand: "pnpm build", builder: "RAILPACK" },
		deploy: {
			drainingSeconds: 90,
			healthcheckPath: "/health",
			healthcheckTimeout: 120,
			limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } },
			preDeployCommand: ["pnpm migrate"],
			startCommand: "pnpm start",
		},
		name: "api",
		tracing: { autoInstrumentation: false, enabled: true },
		variables: {
			"AUTH_CLIENT_IP_HEADER": { type: "literal", value: "x-real-ip" },
			"DATABASE_URL": database.env.DATABASE_URL,
			"HOST": { type: "literal", value: "0.0.0.0" },
			"TRUSTED_PROXY": { type: "literal", value: "100.64.0.0/10" },
		},
	});
});

it.each<ServiceConfigInput & { runs: string[] }>([
	{ preDeploy: "pnpm db:migrate", runs: ["pnpm db:migrate"] },
	{ deploy: { preDeployCommand: ["pnpm db:migrate"] }, runs: ["pnpm db:migrate"] },
	{ preDeploy: [], runs: [] },
])("the app's own migration replaces the default, and an empty list turns it off: %j", ({ runs, ...config }) => {
	const web = webService("api", config);

	expect(web.deploy?.preDeployCommand).toStrictEqual(runs);
});

it("the app's own proxy values replace the defaults, including empty strings", () => {
	const web = webService("api", {
		env: { "AUTH_CLIENT_IP_HEADER": "", "EXTRA": "application", "TRUSTED_PROXY": "10.0.0.0/8" },
	});

	expect(web.variables).toStrictEqual({
		"AUTH_CLIENT_IP_HEADER": { type: "literal", value: "" },
		"EXTRA": { type: "literal", value: "application" },
		"HOST": { type: "literal", value: "0.0.0.0" },
		"TRUSTED_PROXY": { type: "literal", value: "10.0.0.0/8" },
	});
});

it("the app's own build and start replace the defaults, with nothing of the default build left in a Dockerfile", () => {
	const web = webService("api", { build: { builder: "DOCKERFILE" }, start: "pnpm serve" });

	expect(web.build).toStrictEqual({ builder: "DOCKERFILE" });
	expect(web.deploy?.startCommand).toBe("pnpm serve");
});

it("explicit health check and tracing settings replace the defaults", () => {
	const web = webService("api", { healthcheck: "/ready", healthcheckTimeout: 30, tracing: { enabled: false } });

	expect(web.deploy).toMatchObject({ healthcheckPath: "/ready", healthcheckTimeout: 30 });
	expect(web.tracing).toStrictEqual({ enabled: false });
});
