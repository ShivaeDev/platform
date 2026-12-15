import type { Effect, Layer } from "effect";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";

// The plugin of one optional part, which a fake phone has only when its story gives it one. What it adds to the safe area at the bottom of an
// iPhone's page is in pixels. It reopens when the phone has ended the app and opens it again, turns around a turn of the phone, and takes
// the theme that the page gives an iPhone's tab bars.
export interface FakePart {
	readonly addsToBottom?: () => number;
	readonly layer: (system: PhoneSystem) => Layer.Layer<never>;
	readonly reopens?: () => void;
	readonly tabBarTheme?: (dark: boolean) => void;
	readonly turns?: (turn: Effect.Effect<void>) => Effect.Effect<void>;
}

export function themesTabBars(parts: readonly FakePart[]) {
	return (dark: boolean) => {
		for (const part of parts) {
			part.tabBarTheme?.(dark);
		}
	};
}
