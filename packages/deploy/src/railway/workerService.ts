import { type ServiceConfigInput, service } from "railway/iac";

export function workerService(name: string, config: Omit<ServiceConfigInput, "variables">) {
	return service(name, {
		build: { buildCommand: "pnpm build", builder: "RAILPACK" },
		tracing: { autoInstrumentation: false, enabled: true },
		...config,
		deploy: { drainingSeconds: 75, startCommand: "pnpm worker", ...config.deploy },
	});
}
