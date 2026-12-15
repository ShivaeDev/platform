import { Effect, FileSystem, Path, Schema } from "effect";
import { isPurposeName } from "#isPurposeName.ts";
import type { NativeApp } from "#NativeApp.ts";
import { nativeOrigins } from "#nativeOrigins.ts";
import { partsOf } from "#projects/partsOf.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { configProblems } from "#server/release/bundledConfig.ts";
import { ReleaseFailed } from "#server/release/Failed.ts";
import type { ReleaseRequest } from "#server/release/Request.ts";
import { difference, refuseSignedFile } from "#server/release/refuseSignedFile.ts";
import { unpack } from "#server/release/unpack.ts";

const Properties = Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown));

const readProperties = Effect.fn("Native.readProperties")(function* (what: string, input: { readonly file: string } | { readonly text: string }) {
	const [source, options] = "file" in input ? [input.file, {}] : ["-", { input: input.text }];
	const { stdout } = yield* buildTool(`Reading ${what}`, "plutil", ["-convert", "json", "-o", "-", source], options);
	return yield* Schema.decodeEffect(Properties)(stdout).pipe(
		Effect.mapError(() => new ReleaseFailed({ message: `${what} in the signed app cannot be read` })),
	);
});

function textOf(value: unknown): string | undefined {
	return typeof value === "string" ? value : JSON.stringify(value);
}

function entitlementProblems(app: NativeApp, team: string, entitlements: Readonly<Record<string, unknown>>): readonly string[] {
	const declared = Object.entries(Object.assign({}, ...partsOf(app).map(({ ios }) => ios?.entitlements)));
	return [
		...difference("its signing team", textOf(entitlements["com.apple.developer.team-identifier"]), team),
		...declared.flatMap(([name, value]) => difference(`its entitlement ${name}`, textOf(entitlements[name]), textOf(value) ?? "")),
		...(entitlements["get-task-allow"] === true ? ["it is signed for development"] : []),
	];
}

// What iOS asks the person for has to be explained in the app's properties, so an explanation there is a permission.
function permissionsIn(properties: Readonly<Record<string, unknown>>): readonly string[] {
	return Object.keys(properties).filter(isPurposeName);
}

// Compares the signed app with the declaration and the command, and answers with what a person should know of it.
export const checkApp = Effect.fn("Native.checkApp")(function* ({ app, build, version }: ReleaseRequest, file: string, team: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.join(path.dirname(file), "app");
	yield* unpack(file, folder);
	const bundle = path.join(folder, "Payload/App.app");
	yield* buildTool("Checking the app's signature", "codesign", ["--verify", "--strict", bundle]);
	const signature = yield* buildTool("Reading the app's entitlements", "codesign", ["--display", "--entitlements", "-", "--xml", bundle]);
	const entitlements = yield* readProperties("the entitlements", { text: signature.stdout });
	const properties = yield* readProperties("Info.plist", { file: path.join(bundle, "Info.plist") });
	const expected = partsOf(app).flatMap(({ ios }) => permissionsIn(ios?.info ?? {}));
	const permissions = permissionsIn(properties);
	yield* refuseSignedFile([
		...entitlementProblems(app, team, entitlements),
		...difference("its id", textOf(properties.CFBundleIdentifier), app.id),
		...difference("its version", textOf(properties.CFBundleShortVersionString), version),
		...difference("its build number", textOf(properties.CFBundleVersion), String(build)),
		...configProblems(yield* fs.readFileString(path.join(bundle, "capacitor.config.json")), app),
		...expected.filter((name) => !permissions.includes(name)).map((name) => `it does not explain ${name}`),
		...permissions.filter((name) => !expected.includes(name)).map((name) => `it asks for ${name}, which the declaration does not`),
	]);
	return `page ${nativeOrigins(app)[0]}, ${permissions.length === 0 ? "no permissions" : `permissions ${permissions.join(", ")}`}`;
});
