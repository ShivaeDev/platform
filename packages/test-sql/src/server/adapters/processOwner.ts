import { hostname } from "node:os";
import process from "node:process";
import { Context, Effect } from "effect";
import { Digest } from "effect/crypto";

export const WorkerHost = Context.Reference<string>("@shivaedev/test-sql/WorkerHost", { defaultValue: hostname });

export const processOwner = Effect.gen(function* () {
	const digest = yield* Digest.Digest.pipe(Effect.provide(Digest.layerWebCrypto));
	const host = yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(yield* WorkerHost));
	return { host: host.slice(0, 8), pid: process.pid };
});

export function processIsAbsent(pid: number) {
	return Effect.sync(() => {
		try {
			process.kill(pid, 0);
			return false;
		} catch (error) {
			return error instanceof Error && "code" in error && error.code === "ESRCH";
		}
	});
}
