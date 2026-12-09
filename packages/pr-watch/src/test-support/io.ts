import { Deferred, Effect, FileSystem, Layer, PlatformError } from "effect";

export type FileOperation = "read" | "write" | "rename";

export interface Gate {
	readonly reached: Deferred.Deferred<void>;
	readonly release: Deferred.Deferred<void>;
}

export const makeGate = Effect.all({ reached: Deferred.make<void>(), release: Deferred.make<void>() });

export function passGate(gate: Gate | undefined) {
	return gate === undefined ? Effect.void : Deferred.succeed(gate.reached, undefined).pipe(Effect.andThen(Deferred.await(gate.release)));
}

export const makeIo = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const control: { failing?: FileOperation; rename?: Gate | undefined } = {};
	function failure(method: FileOperation) {
		return Effect.fail(PlatformError.systemError({ _tag: "PermissionDenied", method, module: "FileSystem" }));
	}
	const files = FileSystem.makeNoop({
		...fs,
		readFileString: (path) => Effect.suspend(() => (control.failing === "read" ? failure("read") : fs.readFileString(path))),
		rename: (from, to) =>
			Effect.gen(function* () {
				yield* passGate(control.rename);
				if (control.failing === "rename") {
					return yield* failure("rename");
				}
				yield* fs.rename(from, to);
			}),
		writeFileString: (path, text, options) =>
			Effect.suspend(() => (control.failing === "write" ? failure("write") : fs.writeFileString(path, text, options))),
	});
	return {
		control,
		fs,
		layer: Layer.succeed(FileSystem.FileSystem)(files),
	};
});
