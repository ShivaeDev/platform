import type { FailureHandlers, FailuresOption, HandleAppRejections, Unhandled } from "@shivaedev/client/failureChoices.ts";
import type { FieldRejection } from "@shivaedev/form/fieldRejection.ts";
import type { Decoded, FieldFailure, Fields, Name } from "@shivaedev/form/shape.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

export type FailuresChecked<E> = [Unhandled<E>] extends [never]
	? unknown
	: {
			readonly [TTag in Unhandled<E> as `failures.${TTag}`]: `the operation can fail with ${TTag}, a rejection the app declared: say what it shows, for example failures: { ${TTag}: "message" }`;
		};

export type FieldRouted<TFields, E> = E extends { readonly _tag: string; readonly field: infer TField extends string; readonly message: string }
	? string extends TField
		? never
		: [TField] extends [TFields]
			? E
			: never
	: never;

// A notice carries no `field`, so a handler that names a field the form lacks does not compile.
export type FormFailureOutcome<TDescriptor, TFields extends Fields> = (TDescriptor & { readonly field?: never }) | FieldRejection<Name<TFields>>;

export type FormFailuresOption<TFields extends Fields, E, R, TSilent extends boolean> = FailuresOption<
	E,
	Decoded<TFields>,
	FormFailureOutcome<NoticeDescriptor<R>, TFields>,
	TSilent,
	FieldRouted<Name<TFields>, E> | FieldFailure
>;

export type QueryFailureHandlers<E> = FailureHandlers<E, void, NoticeDescriptor>;

export type QueryFailuresOption<E> = [Unhandled<E>] extends [never]
	? { readonly failures?: QueryFailureHandlers<E> }
	: { readonly failures: HandleAppRejections<Unhandled<E>, E, void, NoticeDescriptor> };

export type EditorQueryFailuresOption<TLoaded, E> = [TLoaded] extends [undefined]
	? { readonly queryFailures?: never }
	: [Unhandled<E>] extends [never]
		? { readonly queryFailures?: QueryFailureHandlers<E> }
		: { readonly queryFailures: HandleAppRejections<Unhandled<E>, E, void, NoticeDescriptor> };
