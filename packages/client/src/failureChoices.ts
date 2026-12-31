import type { AppRejection } from "@shivaedev/contract/failureKind.ts";

type Tag<E> = E extends { readonly _tag: infer TTag extends string } ? TTag : never;
type Tagged<E, TTag> = Extract<E, { readonly _tag: TTag }>;

export type FailureChoice<TError, TInput, TOutcome> = "silent" | "message" | ((error: TError, input: TInput) => TOutcome | "silent");

export type FailureHandlers<E, TInput, TOutcome> = {
	readonly [TTag in Tag<E>]?: FailureChoice<Tagged<E, TTag>, TInput, TOutcome>;
};

export type Unhandled<E, TRouted = never> = Tag<Exclude<AppRejection<E>, TRouted>>;

// tsc prints this alias with the tags it still needs, so a missing handler is named in the error.
export type HandleAppRejections<TTags extends string, E, TInput, TOutcome> = {
	readonly [TTag in TTags]: FailureChoice<Tagged<E, TTag>, TInput, TOutcome>;
} & FailureHandlers<E, TInput, TOutcome>;

// Its words are written for the person: a form shows them beside the field, and a button in the corner of the page.
export interface FieldRejected {
	readonly field: string;
	readonly message: string;
}

export type FailuresOption<E, TInput, TOutcome, TSilent extends boolean, TRouted = never> = { readonly silent?: TSilent } & (TSilent extends true
	? { readonly failures?: FailureHandlers<E, TInput, TOutcome> }
	: [Unhandled<E, TRouted>] extends [never]
		? { readonly failures?: FailureHandlers<E, TInput, TOutcome> }
		: { readonly failures: HandleAppRejections<Unhandled<E, TRouted>, E, TInput, TOutcome> });

export interface FailureChoices {
	readonly failures?: Readonly<Record<string, unknown>> | undefined;
	readonly silent?: boolean | undefined;
}
