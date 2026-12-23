import type { JobRegistration, QueueDefinition, ScheduleDefinition } from "#server/definition.ts";

export function queueOf(registration: JobRegistration): QueueDefinition | ScheduleDefinition {
	if (registration._tag === "QueueDefinition") {
		return registration;
	}
	return registration._tag === "QueueWorker" ? registration.queue : registration.schedule;
}
