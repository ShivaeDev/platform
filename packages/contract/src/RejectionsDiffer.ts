import type { RejectionSpecs } from "#rejection.ts";
import type { Raised } from "#runProof.ts";
import type { Identical } from "#wireProof.ts";

type Tags<E> = E extends { readonly _tag: infer TTag extends string } ? TTag : never;
type Listed<TSpecs extends RejectionSpecs> = keyof TSpecs & string;
type AutomaticTags = "InternalServerError" | "ServiceUnavailable";

// Object.assign(new TitleTaken(...), { cause }) raises an intersection that still holds TitleTaken itself. Another class of the
// same tag holds no part identical to the listed one, so the whole of it is left over.
type OtherClass<TListed, TRaised> = TRaised extends unknown ? (TRaised extends TListed & infer TRest ? Identical<TRest, TRaised> : true) : never;

type DifferentClasses<TSpecs extends RejectionSpecs, E> = {
	readonly [TTag in Listed<TSpecs>]: TSpecs extends Readonly<Record<TTag, new (...args: never) => infer TListed>>
		? true extends OtherClass<TListed, Extract<Raised<E>, { readonly _tag: TTag }>>
			? TTag
			: never
		: never;
}[Listed<TSpecs>];

export type RejectionsDiffer<TSpecs extends RejectionSpecs, E> = [Extract<Listed<TSpecs>, AutomaticTags>] extends [never]
	? [Exclude<Tags<Raised<E>>, Listed<TSpecs>> | Exclude<Listed<TSpecs>, Tags<Raised<E>>> | DifferentClasses<TSpecs, E>] extends [never]
		? never
		: true
	: true;
