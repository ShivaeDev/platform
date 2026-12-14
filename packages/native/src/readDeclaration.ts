import { Effect, FileSystem, Path, Schema } from "effect";
import { NativeApp } from "#NativeApp.ts";
import { SyncFailed } from "#SyncFailed.ts";

const FILE = "src/nativeApp.ts";

const decodeModule = Schema.decodeUnknownEffect(Schema.Struct({ nativeApp: NativeApp }));

function messageOf(cause: unknown): string {
	return cause instanceof Error ? cause.message : String(cause);
}

export const readDeclaration = Effect.fn("Native.readDeclaration")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const file = path.join(root, FILE);
	if (!(yield* fs.exists(file))) {
		return yield* new SyncFailed({ message: `${FILE} does not exist; write it with an exported nativeApp made by defineNativeApp` });
	}
	const url = yield* path.toFileUrl(file);
	const module: unknown = yield* Effect.tryPromise({
		catch: (cause) => new SyncFailed({ message: `${FILE} cannot be loaded: ${messageOf(cause)}` }),
		try: () => import(url.href),
	});
	const { nativeApp } = yield* decodeModule(module).pipe(
		Effect.mapError((error) => new SyncFailed({ message: `${FILE} has to export nativeApp, made by defineNativeApp: ${error.message}` })),
	);
	return nativeApp;
});
