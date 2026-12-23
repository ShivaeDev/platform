import { Effect, Layer, Redacted, Schema } from "effect";
import { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { recordedReports } from "#test/app-host/recordedReports.ts";
import { host } from "#test/app-host/story.ts";

const fields = {
	customerRef: Schema.String,
	sealed: Schema.RedactedFromValue(Schema.String),
	sensitiveNote: Schema.String.annotate({ sensitive: true }),
	visible: Schema.String,
};
const Rejected = Schema.Struct({ _tag: Schema.Literal("Rejected"), ...fields });
const Api = RpcGroup.make(
	Rpc.make("reject", { error: Rejected, payload: fields, success: Schema.Void }),
	Rpc.make("crash", { error: Rejected, payload: fields, success: Schema.Void }),
);
const recorded = Effect.fnUntraced(function* (payload: Schema.Struct.Type<typeof fields>) {
	const diagnostic = { ...payload, sealed: Redacted.value(payload.sealed) };
	yield* Effect.logInfo("diagnostic").pipe(Effect.annotateLogs(diagnostic));
	yield* Effect.annotateCurrentSpan(diagnostic);
	return diagnostic;
});
const handlers = rpcHandlers(Api, {
	crash: (payload) =>
		recorded(payload).pipe(Effect.flatMap((diagnostic) => Effect.die(Object.assign(new Error("crashed with token=hidden-token"), diagnostic)))),
	reject: (payload) => recorded(payload).pipe(Effect.andThen(Effect.fail({ _tag: "Rejected" as const, ...payload }))),
});

export const schemaDiagnostics = host.trait(
	"configured",
	"the RPC schemas mark sealed and sensitiveNote, the host's config lists customerRef, and each handler logs and traces its payload before it fails",
	(state) => {
		state.config.sensitiveKeys = ["customerRef"];
		state.build = () =>
			appHost({ config: state.config, group: Api, handlers, policy: "loopback", services: Layer.empty }).pipe(
				Layer.provide(recordedReports(state.reported)),
			);
	},
);

class Lookup extends RpcMiddleware.Service<Lookup>()("@shivaedev/server/test/Lookup") {}
const Guarded = RpcGroup.make(Rpc.make("guarded", { error: InternalServerError, success: Schema.Void })).middleware(Lookup);
const guardedHandlers = Layer.merge(
	rpcHandlers(Guarded, { guarded: () => Effect.void }),
	Layer.succeed(Lookup, () => Effect.die(new Error("Cannot reach postgres://app:hidden-password@localhost/db"))),
);

export const crashingMiddleware = host.trait("configured", "a middleware dies with the address of the database it cannot reach", (state) => {
	state.build = () => appHost({ config: state.config, group: Guarded, handlers: guardedHandlers, policy: "loopback", services: Layer.empty });
});

const Exports = RpcGroup.make(Rpc.make("exportLink", { success: Schema.Struct({ expiresAt: Schema.Date, path: Schema.String }) }));
const exportHandlers = rpcHandlers(Exports, { exportLink: () => Effect.succeed({ expiresAt: new Date(Number.NaN), path: "/exports/hidden-key" }) });

export const unfitAnswer = host.trait(
	"configured",
	"a call answers with a private link, which no schema marks as sensitive, and an end date that is not a date",
	(state) => {
		state.build = () =>
			appHost({ config: state.config, group: Exports, handlers: exportHandlers, policy: "loopback", services: Layer.empty }).pipe(
				Layer.provide(recordedReports(state.reported)),
			);
	},
);
