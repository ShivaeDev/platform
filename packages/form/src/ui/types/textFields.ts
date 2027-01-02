import type { From } from "#ui/from.ts";
import type { PickedLook, TextLook } from "#ui/types/Choices.ts";
import type { Look, Looks, Sets } from "#ui/types/fieldOptions.ts";
import type { Piece } from "#ui/types/Shows.ts";

export type Offers<T> = readonly (readonly [value: T | undefined, word: string | undefined, more?: string | undefined])[];

// One signature, because of two an error names only the last, and the pairs that a page makes with `map` would be read as plain arrays.
export type TextField<P extends string, T, All> = <R = never>(
	label?: string | TextLook<T, All>,
	given?: From<T, R> | Offers<T> | TextLook<T, All>,
	more?: Look & Looks<T> & Sets<T, All>,
) => Piece<P, NoInfer<R>>;

// A kind whose way to pick is said once in client/form.ts. What the view adds goes onto it, and `null` is its own word for nobody.
export type PickedField<P extends string, T, All> = <R = never>(
	label?: string | (Nobody<T> & PickedLook<T, All>),
	given?: From<T, R> | Offers<T> | (Nobody<T> & PickedLook<T, All>),
	more?: Look & Looks<T> & Sets<T, All>,
) => Piece<P, NoInfer<R>>;
type Nobody<T> = null extends T ? { readonly null?: string } : undefined extends T ? { readonly null?: string } : unknown;

export interface IdField<P extends string, T, All, TBrand extends string> {
	<R = never>(label: string | TextLook<T, All>, given: From<T, R> | Offers<T>, more?: Look & Looks<T> & Sets<T, All>): Piece<P, NoInfer<R>>;
	(
		label: `Nobody types a ${TBrand}: give pairs or from(query, pairs) after the label, or say picks(${TBrand}, …) once in client/form.ts and import form from there`,
	): Piece<P>;
}
