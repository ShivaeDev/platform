import type { ProjectPart } from "#projects/Part.ts";

// Why nobody may ship a project with these parts, or undefined when it may go to a store.
export function noReleaseReason(parts: readonly ProjectPart[]): string | undefined {
	return parts.find((part) => part.noRelease !== undefined)?.noRelease;
}
