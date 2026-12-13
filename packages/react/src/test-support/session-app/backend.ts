import { Effect, Layer, Schema } from "effect";
import { RpcGroup } from "effect/rpc";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { InternalServerError, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { layerLiveMemoryProtocol } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";
import { type Backend, Counter } from "#test/client-app/backend.ts";

// The diary is readable only with a session, so a signed-out read answers Unauthorized.
export const Diary = contract("diary", {
	queries: [query("entries", { readPolicy: () => Effect.succeed(true), reads: () => [], rejections: { Unauthorized }, success: Schema.String })],
});

// The workspace is the shell's data: the signed-in root loads it before any page.
export const Workspace = contract("workspace", {
	queries: [
		query("current", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			rejections: { InternalServerError },
			success: Schema.Struct({ name: Schema.String }),
		}),
	],
});

export const Almanac = contract("almanac", {
	queries: [query("today", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String })],
});

export interface SessionBackend extends Backend {
	almanacFails?: boolean;
	diaryReads: number;
	readonly workspaceAnswers: ("InternalServerError" | "the workspace")[];
}

export function sessionBackendProtocol(backend: SessionBackend) {
	const handlers = Layer.mergeAll(
		Counter.application.toLayer({
			"counter.bump": () =>
				Effect.sync(() => {
					backend.count += 1;
				}),
			"counter.count": () =>
				Effect.sync(() => {
					backend.countReads += 1;
					return backend.count;
				}),
		}),
		Almanac.application.toLayer({
			"almanac.today": () =>
				Effect.suspend(() => (backend.almanacFails ? Effect.die(new Error("Broken almanac")) : Effect.succeed("Sunrise at seven"))),
		}),
		Diary.application.toLayer({
			"diary.entries": () =>
				Effect.suspend(() => {
					backend.diaryReads += 1;
					return Effect.fail(new Unauthorized({ message: "Sign in to read the diary" }));
				}),
		}),
		Workspace.application.toLayer({
			"workspace.current": () =>
				backend.workspaceAnswers.shift() === "InternalServerError"
					? Effect.fail(new InternalServerError({ message: "The workspace store did not answer" }))
					: Effect.succeed({ name: "Acme workspace" }),
		}),
	);
	return layerLiveMemoryProtocol(RpcGroup.make().merge(Almanac, Counter, Diary, Workspace), handlers);
}
