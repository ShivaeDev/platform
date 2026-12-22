import { mkdirSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";

export function linkWorkspace(root: string, name: string, directory: string): void {
	const link = join(root, "node_modules", name);
	mkdirSync(dirname(link), { recursive: true });
	symlinkSync(join(root, directory), link, "dir");
}
