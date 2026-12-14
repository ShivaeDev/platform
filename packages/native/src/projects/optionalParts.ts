import type { NativeApp, PartName } from "#NativeApp.ts";
import type { ProjectPart } from "#projects/Part.ts";

interface OptionalPart extends ProjectPart {
	readonly plugin: string;
}

// What each key of parts adds. A plugin brings its own permissions, so none stands here.
const OPTIONAL: Readonly<Record<PartName, OptionalPart>> = {
	haptics: { plugin: "@capacitor/haptics" },
	storeUpdates: { plugin: "@capawesome/capacitor-app-update" },
};

const NAMES: readonly PartName[] = ["haptics", "storeUpdates"];

export function chosenParts({ parts = {} }: NativeApp): readonly ProjectPart[] {
	return NAMES.filter((name) => parts[name] !== undefined).map((name) => ({ ...OPTIONAL[name], plugins: [OPTIONAL[name].plugin] }));
}

export function omittedParts({ parts = {} }: NativeApp): readonly { readonly name: PartName; readonly plugin: string }[] {
	return NAMES.filter((name) => parts[name] === undefined).map((name) => ({ name, plugin: OPTIONAL[name].plugin }));
}
