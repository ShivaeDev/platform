import type { NativeApp, PartName } from "#NativeApp.ts";
import type { ProjectPart } from "#projects/Part.ts";

interface OptionalPart extends ProjectPart {
	// How the declaration names the part, for the message that asks for it.
	readonly declared: string;
	readonly plugin: string;
}

// What each key of parts adds. A plugin brings its own permissions, so none stands here.
const OPTIONAL: Readonly<Record<PartName, OptionalPart>> = {
	haptics: { declared: "haptics: true", plugin: "@capacitor/haptics" },
	storeUpdates: { declared: "storeUpdates: true", plugin: "@capawesome/capacitor-app-update" },
	tabBar: { declared: "tabBar with its dark and light colors", plugin: "@capgo/capacitor-native-navigation" },
};

const NAMES: readonly PartName[] = ["haptics", "storeUpdates", "tabBar"];

export function chosenParts({ parts = {} }: NativeApp): readonly ProjectPart[] {
	return NAMES.filter((name) => parts[name] !== undefined).map((name) => ({ ...OPTIONAL[name], plugins: [OPTIONAL[name].plugin] }));
}

export function omittedParts({ parts = {} }: NativeApp): readonly Pick<OptionalPart, "declared" | "plugin">[] {
	return NAMES.filter((name) => parts[name] === undefined).map((name) => OPTIONAL[name]);
}
