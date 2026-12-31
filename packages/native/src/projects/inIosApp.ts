import type { AppExtension, ProjectPart } from "#projects/Part.ts";
import type { PlistDict } from "#projects/plist.ts";

export function entitlementsOf(parts: readonly ProjectPart[]): PlistDict {
	return Object.assign({}, ...parts.map(({ ios }) => ios?.entitlements));
}

export function extensionsOf(parts: readonly ProjectPart[]): readonly AppExtension[] {
	return parts.flatMap(({ ios }) => ios?.extensions ?? []);
}
