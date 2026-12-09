import { format } from "node:util";

export function consoleLine(args: readonly unknown[]): string {
	return format(...args)
		.split("\n")
		.slice(0, 12)
		.join("\n");
}
