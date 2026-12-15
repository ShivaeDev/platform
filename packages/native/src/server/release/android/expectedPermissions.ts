import { Effect, Option, Path, Schema } from "effect";
import { readIfPresent } from "#files.ts";
import { readInstalled } from "#installed.ts";
import type { NativeApp } from "#NativeApp.ts";
import { androidManifest } from "#projects/androidManifest.ts";
import { partsOf } from "#projects/partsOf.ts";

const AndroidSource = Schema.Struct({ android: Schema.Struct({ src: Schema.String }) });

function permissionsIn(manifest: string): readonly string[] {
	return [...manifest.replaceAll(/<!--[\s\S]*?-->/gu, "").matchAll(/<uses-permission(?:-sdk-23)?\s[^>]*>/gu)]
		.map(([element]) => element)
		.filter((element) => !/tools:node="remove(?:All)?"/u.test(element))
		.flatMap((element) => /android:name="(?<name>[^"]+)"/u.exec(element)?.groups?.name ?? []);
}

export interface ExpectedPermissions {
	readonly allowed: readonly string[];
	readonly declared: readonly string[];
}

// The permissions the declaration asks for, and those that a plugin the application lists asks for in its own manifest.
export const expectedPermissions = Effect.fn("Native.expectedPermissions")(function* (root: string, app: NativeApp) {
	const path = yield* Path.Path;
	const { plugins } = yield* readInstalled(root, app, ["android"]);
	const folders = plugins.map(({ folder, manifest }) =>
		path.join(
			folder,
			Option.match(Schema.decodeUnknownOption(AndroidSource)(manifest.capacitor), {
				onNone: () => "android",
				onSome: ({ android }) => android.src,
			}),
		),
	);
	const projects = [...folders, path.join(root, "android/capacitor-cordova-android-plugins")];
	const manifests = yield* Effect.forEach(projects, (folder) => readIfPresent(path.join(folder, "src/main/AndroidManifest.xml")));
	const parts = partsOf(app);
	const declared = permissionsIn(androidManifest(parts));
	const behind = parts.flatMap(({ android }) => android?.broughtPermissions ?? []);
	const brought = manifests
		.flatMap(Option.toArray)
		.flatMap((content) => permissionsIn(new TextDecoder().decode(content).replaceAll(/\$\{applicationId\}/gu, app.id)));
	// AndroidX gives every app this one, which only the app itself can use.
	const own = `${app.id}.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`;
	return { allowed: [...declared, ...brought, ...behind, own], declared } satisfies ExpectedPermissions;
});
