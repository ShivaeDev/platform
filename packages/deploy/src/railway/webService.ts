import { type ServiceConfigInput, service } from "railway/iac";

export function webService(name: string, config: Omit<ServiceConfigInput, "variables">) {
	return service(name, {
		build: { buildCommand: "pnpm build", builder: "RAILPACK" },
		tracing: { autoInstrumentation: false, enabled: true },
		...config,
		deploy: {
			// A web process that also runs jobs first gives its open requests and commands 20 seconds and then its running jobs 65.
			drainingSeconds: 90,
			healthcheckPath: "/health",
			healthcheckTimeout: 120,
			preDeployCommand: ["pnpm migrate"],
			// Started by pnpm, the app would share its memory with pnpm, which needs about 50 MB.
			startCommand: "node src/server/main.ts start",
			...config.deploy,
		},
		env: {
			"AUTH_CLIENT_IP_HEADER": "x-real-ip",
			"HOST": "0.0.0.0",
			"TRUSTED_PROXY": "100.64.0.0/10",
			...config.env,
		},
	});
}
