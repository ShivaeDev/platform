import { Context, Option } from "effect";
import type { Rpc } from "effect/rpc";
import { expect, it } from "vitest";
import type { ClientMatchesModule } from "#clientMatchesModule.ts";
import { LiveSync } from "#LiveSync.ts";
import { LIVE_SYNC, liveSyncRpc } from "#liveSyncRpc.ts";
import { CommandInvalidation } from "#serverMetadata.ts";

function shapes(requests: ReadonlyMap<string, Rpc.AnyWithProps>) {
	return [...requests].map(([tag, rpc]) => ({
		error: rpc.errorSchema.ast,
		invalidates: Option.map(Context.getOption(rpc.annotations, CommandInvalidation), ({ invalidates }) => invalidates(undefined, undefined)),
		middlewares: rpc.middlewares.size,
		payload: rpc.payloadSchema.ast,
		success: rpc.successSchema.ast,
		tag,
	}));
}

const TYPES_MATCH: ClientMatchesModule<typeof liveSyncRpc, typeof LiveSync.application> = true;

it("the browser's sync command has the tag, schemas and invalidations of the host's contract, which invalidate nothing", () => {
	expect(shapes(liveSyncRpc.requests)).toStrictEqual(shapes(LiveSync.application.requests));
	expect(shapes(liveSyncRpc.requests)).toMatchObject([{ invalidates: Option.some([]), tag: LIVE_SYNC }]);
	expect(TYPES_MATCH).toBe(true);
});
