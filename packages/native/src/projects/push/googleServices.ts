import { Config, Effect, FileSystem, Option, Path, Schema } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { repositoryOf } from "#repositoryOf.ts";
import { SyncFailed } from "#SyncFailed.ts";

const VARIABLE = "GOOGLE_SERVICES_FILE";

const AndroidClient = Schema.Struct({ packageName: Schema.String }).pipe(Schema.encodeKeys({ packageName: "package_name" }));

const ClientInfo = Schema.Struct({ android: AndroidClient, appId: Schema.String }).pipe(
	Schema.encodeKeys({ android: "android_client_info", appId: "mobilesdk_app_id" }),
);

const Client = Schema.Struct({ info: ClientInfo }).pipe(Schema.encodeKeys({ info: "client_info" }));

const Services = Schema.fromJsonString(Schema.Struct({ client: Schema.Array(Client) }));

const REMEDY = "Download google-services.json from Firebase console > Project settings > Your apps";

// The debug build is an app of its own to Google, and Gradle stops at a file that does not know it.
function idsOf(id: string): readonly string[] {
	return [id, `${id}.debug`];
}

const serviceFile = Effect.fn("Native.serviceFile")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const named = Option.filter(yield* Config.String(VARIABLE).pipe(Config.option), (value) => value !== "");
	if (Option.isNone(named)) {
		return yield* new SyncFailed({
			message: `The push part needs your Firebase project's settings for Android. ${REMEDY}, keep it outside the repository and set the variable ${VARIABLE} to its path`,
		});
	}
	const place = path.resolve(root, named.value);
	const found = yield* fs
		.realPath(place)
		.pipe(Effect.mapError(() => new SyncFailed({ message: `There is no file at ${place}, which the variable ${VARIABLE} names. ${REMEDY}` })));
	const repository = yield* fs.realPath((yield* repositoryOf(root)) ?? root);
	if (`${found}${path.sep}`.startsWith(`${repository}${path.sep}`)) {
		return yield* new SyncFailed({
			message: `Move google-services.json out of the repository, where one careless commit would publish it: ${found}`,
		});
	}
	return found;
});

// Google's settings for the Android app, which tell its messaging whose app this is, and the id that Google gave the app.
export const googleServices = Effect.fn("Native.googleServices")(function* (root: string, { id }: Pick<NativeApp, "id">) {
	const fs = yield* FileSystem.FileSystem;
	const file = yield* serviceFile(root);
	const content = yield* fs.readFile(file);
	const { client } = yield* Schema.decodeEffect(Services)(new TextDecoder().decode(content)).pipe(
		Effect.mapError(() => new SyncFailed({ message: `${file} is no google-services.json. ${REMEDY}` })),
	);
	const known = new Map(client.map(({ info }) => [info.android.packageName, info.appId]));
	const missing = idsOf(id).filter((each) => !known.has(each));
	if (missing.length > 0) {
		return yield* new SyncFailed({
			message: `${file} does not know ${missing.join(" and ")}. Add an Android app with ${missing.length === 1 ? "that package name" : "each of these package names"} to the Firebase project, then download google-services.json again`,
		});
	}
	return { appId: known.get(id) ?? "", content };
});
