import type { PageVersion } from "#feed/PageVersion.ts";
import type { NativeApp } from "#NativeApp.ts";
import type { PlistDict } from "#projects/plist.ts";

export type LinkData = Readonly<Record<string, string>>;

export interface LinkFilter {
	readonly data: readonly LinkData[];
	readonly verified: boolean;
}

// Everything one key of the declaration adds to the projects. A key that is left out adds no part, so it leaves no trace. Brought
// permissions are those that a library behind the plugin asks for and the plugin's own manifest does not name, and access reasons say, by
// Apple's names, why native code calls an interface that Apple wants a reason for.
export interface ProjectPart {
	readonly android?: {
		readonly broughtPermissions?: readonly string[];
		readonly debugFiles?: Readonly<Record<string, string>>;
		readonly links?: readonly LinkFilter[];
		readonly metaData?: Readonly<Record<string, string>>;
		// What Gradle fills into the manifest. In the debug build each ends in .debug, as its id does, so it and the store's app
		// never compete for a link.
		readonly placeholders?: Readonly<Record<string, string>>;
	};
	readonly capacitor?: (page: PageVersion, app: NativeApp) => Readonly<Record<string, object>>;
	readonly ios?: {
		readonly accessReasons?: Readonly<Record<string, string>>;
		readonly entitlements?: PlistDict;
		readonly info?: PlistDict;
	};
	readonly noRelease?: string;
	readonly plugins?: readonly string[];
}
