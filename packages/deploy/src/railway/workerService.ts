import { type ServiceConfigInput, service } from "railway/iac";

export function workerService(name: string, config: Omit<ServiceConfigInput, "variables">) {
	return service(name, {
		tracing: { autoInstrumentation: false, enabled: true },
		...config,
		deploy: { drainingSeconds: 75, ...config.deploy },
	});
}
