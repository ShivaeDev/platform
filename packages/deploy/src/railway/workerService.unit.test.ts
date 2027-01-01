import { expect, it } from "vitest";
import { workerService } from "#railway/workerService.ts";

it("workers retain application settings alongside the draining default", () => {
	const worker = workerService("jobs", {
		build: "pnpm build:worker",
		deploy: { limitOverride: { containers: { cpu: 1 } } },
		env: { "QUEUE": "mail" },
		start: "pnpm jobs",
	});

	expect(worker).toMatchObject({
		build: { buildCommand: "pnpm build:worker" },
		deploy: { drainingSeconds: 75, limitOverride: { containers: { cpu: 1 } }, startCommand: "pnpm jobs" },
		name: "jobs",
		tracing: { autoInstrumentation: false, enabled: true },
		variables: { "QUEUE": { type: "literal", value: "mail" } },
	});
	expect(worker.deploy?.preDeployCommand).toBeUndefined();
	expect(worker.variables).not.toHaveProperty("TRUSTED_PROXY");
	expect(worker.variables).not.toHaveProperty("AUTH_CLIENT_IP_HEADER");
});

it("a worker builds by the script of the starter, starts without pnpm beside it, and keeps the app's own draining time", () => {
	const worker = workerService("jobs", { deploy: { drainingSeconds: 120 } });

	expect(worker.build).toStrictEqual({ buildCommand: "pnpm build", builder: "RAILPACK" });
	expect(worker.deploy).toMatchObject({ drainingSeconds: 120, startCommand: "node src/server/main.ts worker" });
});
