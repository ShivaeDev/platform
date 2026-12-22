import { Effect, Layer, Schema } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { Rpc, RpcGroup } from "effect/rpc";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { Conflict, InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { servedHandlers } from "@shivaedev/server/servedHandlers.ts";
import { RequestTracing } from "#middleware.ts";

export const SaveOutcome = Schema.Literals(["name taken", "storage unavailable", "storage fails", "storage crashes", "storage returns text"]);

const Rejection = Schema.Union([Conflict, InternalServerError, ServiceUnavailable]);
export const Api = RpcGroup.make(
	Rpc.make("Save", { error: Rejection, payload: { outcome: SaveOutcome, storageDetail: Schema.String }, success: Schema.String }),
).middleware(RequestTracing);
export const Handlers = servedHandlers(
	Api,
	rpcHandlers(Api, {
		Save: ({ outcome, storageDetail }) =>
			Effect.suspend((): Effect.Effect<never, Conflict | ServiceUnavailable | Error | string> => {
				if (outcome === "name taken") {
					return Effect.fail(new Conflict({ field: "name", message: "Name is taken" }));
				}
				if (outcome === "storage unavailable") {
					return Effect.fail(new ServiceUnavailable({ message: "Storage is unavailable" }));
				}
				const storageError = new Error(`Storage failed with ${storageDetail}`);
				if (outcome === "storage returns text") {
					return Effect.fail(storageError.message);
				}
				return outcome === "storage crashes" ? Effect.die(storageError) : Effect.fail(storageError);
			}),
	}),
).pipe(Layer.provide(liveServerLayer.pipe(Layer.provide(Reactivity.layer))));
