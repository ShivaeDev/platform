import type { NativeApp, PartName } from "#NativeApp.ts";
import packageInfo from "#package.json" with { type: "json" };
import type { ProjectPart } from "#projects/Part.ts";

interface OptionalPart extends ProjectPart {
	// How the declaration names the part, for the message that asks for it.
	readonly declared: string;
	readonly plugins: readonly string[];
}

const { companions } = packageInfo;

// What each key of parts adds. A plugin brings its own permissions, so none stands here, and package.json names the plugin for Quality too.
const OPTIONAL: Readonly<Record<PartName, OptionalPart>> = {
	haptics: { declared: "haptics: true", plugins: companions["./client/parts/haptics.ts"] },
	storeUpdates: { declared: "storeUpdates: true", plugins: companions["./client/parts/storeUpdates.ts"] },
	tabBar: { declared: "tabBar with its dark and light colors", plugins: companions["./client/parts/tabBar.ts"] },
};

const NAMES: readonly PartName[] = ["haptics", "storeUpdates", "tabBar"];

export function chosenParts({ parts = {} }: NativeApp): readonly ProjectPart[] {
	return NAMES.filter((name) => parts[name] !== undefined).map((name) => OPTIONAL[name]);
}

export function omittedParts({ parts = {} }: NativeApp): readonly Pick<OptionalPart, "declared" | "plugins">[] {
	return NAMES.filter((name) => parts[name] === undefined).map((name) => OPTIONAL[name]);
}
