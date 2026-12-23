import { Data, type Effect, type Schema, type Scope } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRef from "effect/reactivity/AtomRef";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { Reactivity } from "effect/reactivity/Reactivity";
import type { Origins } from "#draftValues.ts";
import type { FieldPath, ValueAt } from "#fieldPath.ts";
import type { FieldMessages } from "#messages.ts";
import type { PersistedDraftConfig } from "#persistence.ts";

export type Fields = Schema.Struct.Fields;

export type Encoded<TFields extends Fields> = Schema.Struct.Encoded<TFields>;

export type Decoded<TFields extends Fields> = Schema.Struct.Type<TFields>;

export type Name<TFields extends Fields> = keyof Encoded<TFields> & string;

export type Path<TName extends string = string> = readonly [TName, ...PropertyKey[]];

export type Services<TFields extends Fields, R> = R | Schema.Struct.DecodingServices<TFields>;

export class FieldFailure extends Data.TaggedError("FieldFailure")<{
	readonly message: string;
	readonly path: string;
	readonly segments?: Path;
}> {}

export class Invalid extends Data.TaggedError("Invalid")<{
	readonly messages: FieldMessages;
}> {}

export interface Submitter<TName extends string> {
	readonly fail: (path: TName | Path<TName>, message: string) => Effect.Effect<never, FieldFailure>;
}

export type Config<TFields extends Fields, A, E, R, TRuntimeError> = {
	readonly initialValues: Encoded<TFields>;
	readonly onSubmit: (
		values: Decoded<TFields>,
		submitter: Submitter<Name<TFields>>,
		submitted: Encoded<TFields>,
	) => Effect.Effect<A, E, R | Scope.Scope | AtomRegistry | Reactivity>;
	readonly persistedDraft?: PersistedDraftConfig | undefined;
	readonly savedValues?: (value: A) => Encoded<TFields>;
} & ([Exclude<Services<TFields, R>, Scope.Scope | AtomRegistry | Reactivity>] extends [never]
	? { readonly runtime?: Atom.AtomRuntime<Services<TFields, R>, TRuntimeError> }
	: { readonly runtime: Atom.AtomRuntime<Services<TFields, R>, TRuntimeError> });

export interface Snapshot<TFields extends Fields> {
	readonly decoded: Decoded<TFields>;
	readonly encoded: Encoded<TFields>;
}

export interface Form<TFields extends Fields, A, E, TRuntimeError> {
	readonly blur: (name: Name<TFields>) => void;
	readonly change: <TKey extends Name<TFields>>(name: TKey, value: Encoded<TFields>[TKey]) => void;
	readonly changeAt: <const TPath extends Path<Name<TFields>> & FieldPath<Encoded<TFields>>>(
		path: TPath,
		value: ValueAt<Encoded<TFields>, TPath>,
	) => void;
	readonly dirty: Atom.Atom<boolean>;
	readonly error: (name: Name<TFields>) => Atom.Atom<string | undefined>;
	readonly errorAt: (path: Path<Name<TFields>> | readonly []) => Atom.Atom<string | undefined>;
	readonly field: <TKey extends Name<TFields>>(name: TKey) => AtomRef.AtomRef<Encoded<TFields>[TKey]>;
	readonly fieldAt: <const TPath extends Path<Name<TFields>> & FieldPath<Encoded<TFields>>>(
		path: TPath,
	) => AtomRef.AtomRef<ValueAt<Encoded<TFields>, TPath>>;
	// Whether the form opened with text that an earlier visit left, until that text is saved or thrown away.
	readonly fromBefore: Atom.Atom<boolean>;
	// The value each edited field grew from; a newer value from the server does not move it.
	readonly origins: AtomRef.ReadonlyRef<Origins<Encoded<TFields>>>;
	readonly receive: (values: Encoded<TFields>) => void;
	readonly revert: () => void;
	readonly schema: Schema.Struct<TFields>;
	readonly submit: Atom.AtomResultFn<void, A, E | TRuntimeError | FieldFailure | Invalid>;
	readonly submitting: Atom.Atom<boolean>;
	readonly validate: Atom.AtomResultFn<void, Snapshot<TFields>, TRuntimeError | Invalid>;
	readonly values: AtomRef.AtomRef<Encoded<TFields>>;
}

export type Holder = AtomRef.ReadonlyRef<Readonly<Record<string, unknown>>>;
