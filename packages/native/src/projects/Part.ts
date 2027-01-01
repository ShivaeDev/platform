import type { Config, Effect, FileSystem, Path, PlatformError } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import type { PageVersion } from "#feed/PageVersion.ts";
import type { NativeApp } from "#NativeApp.ts";
import type { PlistDict } from "#projects/plist.ts";
import type { TemplateEdit } from "#projects/templateEdits.ts";
import type { SyncFailed } from "#SyncFailed.ts";

export type LinkData = Readonly<Record<string, string>>;

type Files = Readonly<Record<string, string>>;

export interface Supplied {
	readonly files: Readonly<Record<string, Uint8Array>>;
	readonly strings: Files;
}

export interface AppExtension {
	// The folder of its Swift files, assets and texts, from the folder of the Xcode project.
	readonly code: string;
	readonly entitlements: PlistDict;
	readonly id: string;
	readonly name: string;
	readonly point: string;
	readonly principal?: string;
}

export interface LinkFilter {
	readonly data: readonly LinkData[];
	readonly verified: boolean;
}

// Everything one key of the declaration adds to the projects. A key that is left out adds no part, so it leaves no trace.
//
// Brought permissions are those that a library behind the plugin asks for and the plugin's own manifest does not name, and access reasons say,
// by Apple's names, why native code calls an interface that Apple wants a reason for. What Gradle fills into the manifest as a placeholder
// ends in .debug in the debug build, as its id does, so it and the store's app never compete for a link.
//
// Code holds Java classes beside the MainActivity by their names, components what the manifest's application element gets, and gradle what runs
// after the rest of the app's build file. A signed app has to name the needed classes and must not name the removed ones of a plugin. Page
// plugins are classes of the part's own code that the page calls, which no package brings and the projects therefore register, and page controller
// is Swift inside the class of the page's view controller. Edits change
// files that Capacitor's template brings, and an extension is an app inside the app that iOS runs by itself. Extension
// info goes into the properties of every extension, whichever part brings it.
//
// Supplied files stay outside the repository, and their strings are the resources that Gradle makes of them.
export interface ProjectPart {
	readonly android?: {
		readonly broughtPermissions?: readonly string[];
		readonly code?: Files;
		readonly components?: string;
		readonly classes?: { readonly needed: readonly string[]; readonly removed: readonly string[] };
		readonly debugFiles?: Files;
		readonly features?: readonly string[];
		readonly gradle?: string;
		readonly links?: readonly LinkFilter[];
		readonly metaData?: Files;
		readonly pagePlugins?: readonly string[];
		readonly permissions?: readonly string[];
		readonly placeholders?: Files;
		readonly resources?: Files;
		readonly supplied?: (
			root: string,
		) => Effect.Effect<
			Supplied,
			Config.ConfigError | PlatformError.PlatformError | SyncFailed,
			ChildProcessSpawner.ChildProcessSpawner | FileSystem.FileSystem | Path.Path
		>;
	};
	readonly capacitor?: (page: PageVersion, app: NativeApp) => Readonly<Record<string, object>>;
	readonly ios?: {
		readonly accessReasons?: Files;
		readonly edits?: Readonly<Record<string, readonly TemplateEdit[]>>;
		readonly entitlements?: PlistDict;
		readonly extensions?: readonly AppExtension[];
		readonly extensionInfo?: PlistDict;
		readonly files?: Files;
		readonly info?: PlistDict;
		readonly pageController?: string;
		readonly pagePlugins?: readonly string[];
	};
	readonly noRelease?: string;
	readonly plugins?: readonly string[];
}
