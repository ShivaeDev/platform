import type { Effect, Option, Schema } from "effect";
import type { Key } from "@shivaedev/changes/keys.ts";
import type { Operation, PayloadSchema } from "#operation.ts";
import type { Loose } from "#operationDeclaration.ts";
import type { QueryReadPolicy, Viewer } from "#readPolicy.ts";
import type { QueryReadDenied } from "#readPolicyErrors.ts";
import type { RejectionSpecs } from "#rejection.ts";
import type { RunBody, RunCheck, RunEffect, SpecsOf } from "#runProof.ts";

export interface ServedQuery<
	TName extends string,
	TPayload extends Schema.Top,
	TSuccess extends Schema.Top,
	TSpecs extends RejectionSpecs,
	TPolicyError,
	TPolicyServices,
	TRun extends Effect.Effect<unknown, unknown, unknown>,
> extends Operation<TName, TPayload, TSuccess, TSpecs> {
	readonly kind: "query";
	readonly readPolicy: QueryReadPolicy<TPayload["Type"], TPolicyError, TPolicyServices>;
	reads: (payload: TPayload["Type"], viewer: Option.Option<Viewer>) => readonly Key[];
	readonly run: (payload: TPayload["Type"]) => TRun;
}

export interface ServedCommand<
	TName extends string,
	TPayload extends Schema.Top,
	TSuccess extends Schema.Top,
	TSpecs extends RejectionSpecs,
	TRun extends Effect.Effect<unknown, unknown, unknown>,
> extends Operation<TName, TPayload, TSuccess, TSpecs> {
	invalidates: (payload: TPayload["Type"], result: Effect.Success<TRun>, viewer?: Option.Option<Viewer>) => readonly Key[];
	readonly kind: "command";
	readonly run: (payload: TPayload["Type"]) => TRun;
}

export interface NoPolicy {
	readonly "the query declares no readPolicy": never;
}

type CheckedRun<TRun extends Effect.Effect<unknown, unknown, unknown>, TPolicyError, TPolicyServices> = [NoPolicy] extends [TPolicyError]
	? TRun
	: Effect.Effect<Effect.Success<TRun>, Effect.Error<TRun> | TPolicyError | QueryReadDenied, Effect.Services<TRun> | TPolicyServices>;

interface RunFields<TPayload extends Schema.Top | Schema.Struct.Fields, TYielded, TReturn> {
	readonly payload?: TPayload;
	readonly run?: RunBody<PayloadSchema<TPayload>["Type"], TYielded, TReturn>;
}

// A run required where its types are inferred makes TypeScript report a declaration without run against default type
// arguments, hiding the declaration's own mistakes; requiring it apart keeps those errors.
export type RunDeclaration<TPayload extends Schema.Top | Schema.Struct.Fields, TYielded, TReturn> = RunFields<TPayload, TYielded, TReturn> &
	NoInfer<{ readonly run: RunBody<never, unknown, unknown> }>;

export type RunQueryDeclaration<
	TName extends string,
	TPayload extends Schema.Top | Schema.Struct.Fields,
	TYielded,
	TReturn,
	TPolicyError,
	TPolicyServices,
> = RunDeclaration<TPayload, TYielded, TReturn> & {
	readonly readPolicy?: QueryReadPolicy<PayloadSchema<TPayload>["Type"], TPolicyError, TPolicyServices>;
	readonly reads?: (payload: PayloadSchema<TPayload>["Type"], viewer: Option.Option<Viewer>) => readonly Key[];
} & NoInfer<RunCheck<TName, TReturn>>;

export type ServedQueryOf<
	TName extends string,
	TPayload extends Schema.Top | Schema.Struct.Fields,
	TYielded,
	TReturn,
	TPolicyError,
	TPolicyServices,
> = [TName] extends [string]
	? ServedQuery<
			TName,
			PayloadSchema<TPayload>,
			Schema.Void,
			SpecsOf<undefined>,
			Exclude<TPolicyError, NoPolicy>,
			TPolicyServices,
			CheckedRun<RunEffect<TYielded, TReturn>, TPolicyError, TPolicyServices>
		>
	: never;

export type ServedCommandOf<TName extends string, TPayload extends Schema.Top | Schema.Struct.Fields, TYielded, TReturn> = ServedCommand<
	TName,
	PayloadSchema<TPayload>,
	Schema.Void,
	SpecsOf<undefined>,
	RunEffect<TYielded, TReturn>
>;

// Object keys are sorted, so invalidates is checked before run and cannot see its result: it is called without one, and
// run announces what it learns with invalidateOnCommit.
export type RunCommandDeclaration<TName extends string, TPayload extends Schema.Top | Schema.Struct.Fields, TYielded, TReturn> = RunDeclaration<
	TPayload,
	TYielded,
	TReturn
> & {
	readonly invalidates?: (payload: PayloadSchema<TPayload>["Type"], viewer?: Option.Option<Viewer>) => readonly Key[];
} & NoInfer<RunCheck<TName, TReturn>>;

export type RunGenerator = (payload: never) => Generator<Effect.Effect<unknown, unknown, unknown>, unknown, never>;

export interface LooseQuery extends Loose {
	readonly readPolicy?: QueryReadPolicy<unknown, unknown, unknown>;
	readonly reads?: (payload: unknown, viewer: Option.Option<Viewer>) => readonly Key[];
	readonly run?: RunGenerator;
}

type Invalidates = (payload: unknown, result: unknown, viewer?: Option.Option<Viewer>) => readonly Key[];

export type LooseCommand =
	| (Loose & { readonly invalidates?: Invalidates; readonly run?: undefined })
	| {
			readonly invalidates?: (payload: unknown, viewer?: Option.Option<Viewer>) => readonly Key[];
			readonly payload?: Schema.Top | Schema.Struct.Fields;
			readonly run: RunGenerator;
	  };

export function withAutomatic(declaration: LooseQuery | LooseCommand): Loose {
	const { payload, run } = declaration;
	return run === undefined ? declaration : { ...(payload === undefined ? {} : { payload }) };
}

export function invalidatesOf(declaration: LooseCommand): Invalidates {
	if (declaration.run === undefined) {
		return declaration.invalidates ?? (() => []);
	}
	const { invalidates } = declaration;
	return invalidates === undefined ? () => [] : (payload, _result, viewer) => invalidates(payload, viewer);
}
