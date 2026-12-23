import type { Effect, Schema } from "effect";
import type { Rpc, RpcMiddleware } from "effect/rpc";
import type { subjectMiddleware } from "#subjectMiddleware.ts";

export interface SubjectDeclaration {
	// Whether a caller may name another account's data, which tells a browser which contracts to bind to that account.
	readonly delegated: boolean;
	readonly error: Schema.Top;
	readonly middleware: Effect.Effect<RpcMiddleware.Any, unknown, unknown>;
}

export type SubjectProvides<TSubject extends SubjectDeclaration> =
	Effect.Success<TSubject["middleware"]> extends RpcMiddleware.RpcMiddleware<infer TProvides, infer _E, infer _R> ? TProvides : never;

export type WithSubject<TRpcs extends Rpc.Any, TSubject extends SubjectDeclaration | undefined> = TSubject extends SubjectDeclaration
	? Rpc.AddMiddleware<TRpcs, ReturnType<typeof subjectMiddleware<TSubject>>>
	: TRpcs;
