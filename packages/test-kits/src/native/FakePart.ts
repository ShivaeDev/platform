import type { Layer } from "effect";
import type { PhoneSystem } from "#native/adapters/phonePlugins.ts";

// The plugin of one optional part, which a fake phone has only when its story gives it one.
export interface FakePart {
	readonly layer: (system: PhoneSystem) => Layer.Layer<never>;
	// The phone ended the app and opens it again.
	readonly reopens?: () => void;
}
