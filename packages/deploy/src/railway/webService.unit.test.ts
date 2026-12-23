import { postgres, type ServiceConfigInput } from "railway/iac";
import { expect, it } from "vitest";
import { webService } from "#railway/webService.ts";

it("web services carry health check, tracing, migration, draining and proxy defaults alongside application settings", () => {
	const database = postgres("database");
	const web = webService("api", {
		build: { buildCommand: "pnpm compile", builder: "RAILPACK" },
		deploy: { limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } } },
		env: { "DATABASE_URL": database.env.DATABASE_URL },
		start: "pnpm serve",
	});

	expect(web).toMatchObject({
		build: { buildCommand: "pnpm compile", builder: "RAILPACK" },
		deploy: {
			drainingSeconds: 90,
			healthcheckPath: "/health",
			healthcheckTimeout: 120,
			limitOverride: { containers: { cpu: 2, memoryBytes: 1_073_741_824 } },
			preDeployCommand: ["pnpm migrate"],
			startCommand: "pnpm serve",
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

it.each<ServiceConfigInput>([
	{ preDeploy: "pnpm db:migrate" },
	{ preDeployCommand: ["pnpm db:migrate"] },
	{ run: { preDeploy: "pnpm db:migrate" } },
	{ deploy: { preDeployCommand: ["pnpm db:migrate"] } },
])("explicit migration options replace the default: %j", (config) => {
	const web = webService("api", { ...config, start: "pnpm start" });

	expect(web.deploy?.preDeployCommand).toStrictEqual(["pnpm db:migrate"]);
});

it.each<ServiceConfigInput>([{ preDeploy: [] }, { deploy: { preDeployCommand: [] } }])(
	"an explicit empty migration list disables migration: %j",
	(config) => {
		const web = webService("api", { ...config, start: "pnpm start" });

		expect(web.deploy?.preDeployCommand).toStrictEqual([]);
	},
);

it("explicit proxy values replace the defaults, including empty strings", () => {
	const web = webService("api", {
		env: { "AUTH_CLIENT_IP_HEADER": "", "EXTRA": "application", "TRUSTED_PROXY": "10.0.0.0/8" },
		start: "pnpm start",
	});

	expect(web.variables).toStrictEqual({
		"AUTH_CLIENT_IP_HEADER": { type: "literal", value: "" },
		"EXTRA": { type: "literal", value: "application" },
		"HOST": { type: "literal", value: "0.0.0.0" },
		"TRUSTED_PROXY": { type: "literal", value: "10.0.0.0/8" },
	});
});

it("explicit health check and tracing settings replace the defaults", () => {
	const web = webService("api", { healthcheck: "/ready", healthcheckTimeout: 30, tracing: { enabled: false } });

	expect(web.deploy).toMatchObject({ healthcheckPath: "/ready", healthcheckTimeout: 30 });
	expect(web.tracing).toStrictEqual({ enabled: false });
});
