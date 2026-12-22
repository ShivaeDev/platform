import { join } from "node:path";

export function programFiles(directory: string) {
	return { journal: join(directory, "journal.txt"), reports: join(directory, "reports.txt"), shared: join(directory, "shared.txt") };
}
