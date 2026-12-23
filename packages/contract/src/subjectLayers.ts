import { type Context, type Effect, Layer } from "effect";
import { Rpc, type RpcGroup, type RpcMiddleware } from "effect/rpc";
import type { SubjectDeclaration } from "#subject.ts";
import { SUBJECT_TYPE_ID } from "#subjectMiddleware.ts";

type Middleware<R extends Rpc.Any> = R extends { readonly middlewares: ReadonlySet<infer TMiddleware> }
	? Extract<TMiddleware, { readonly [SUBJECT_TYPE_ID]: SubjectDeclaration }>
	: never;

function isSubject(middleware: RpcMiddleware.AnyServiceWithProps): middleware is RpcMiddleware.AnyServiceWithProps & {
	readonly [SUBJECT_TYPE_ID]: SubjectDeclaration;
} {
	return SUBJECT_TYPE_ID in middleware;
}

export function subjectLayers<R extends Rpc.Any>(
	group: RpcGroup.RpcGroup<R>,
): Layer.Layer<
	Context.Service.Identifier<Middleware<R>>,
	Effect.Error<Middleware<R>[typeof SUBJECT_TYPE_ID]["middleware"]>,
	Effect.Services<Middleware<R>[typeof SUBJECT_TYPE_ID]["middleware"]>
>;
export function subjectLayers(group: RpcGroup.RpcGroup<Rpc.Any>): Layer.Layer<never, unknown, unknown> {
	const middlewares = [...group.requests.values()].flatMap((rpc): RpcMiddleware.AnyServiceWithProps[] =>
		Rpc.isRpc(rpc) ? [...rpc.middlewares] : [],
	);
	const subjects = new Set(middlewares.filter(isSubject));
	return Layer.mergeAll(Layer.empty, ...Array.from(subjects, (subject) => Layer.effect(subject, subject[SUBJECT_TYPE_ID].middleware)));
}
