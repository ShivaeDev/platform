import { runCommandLine } from "#test/runCommandLine.ts";

interface SyncedPlace {
	readonly root: string;
	readonly services: string;
}

export function runSync({ root, services }: SyncedPlace, args: readonly string[], searched?: string) {
	return runCommandLine(root, ["sync", ...args], { "GOOGLE_SERVICES_FILE": services, ...(searched === undefined ? {} : { "PATH": searched }) });
}
