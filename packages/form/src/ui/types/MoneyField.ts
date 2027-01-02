import type { Look, Looks, Sets, Typing } from "#ui/types/fieldOptions.ts";
import type { Money } from "#ui/types/Money.ts";
import type { Piece } from "#ui/types/Shows.ts";
import type { NoWayBack, Offers } from "#ui/types/textFields.ts";

type SaysMoney = 'Say the currency after the label: euros, which is money("EUR") from @shivaedev/money/money.ts';
export interface MoneyField<P extends string, T, All> {
	(label: SaysMoney): Piece<P>;
	<const G extends Offers<T> | Money>(
		label: null extends T ? NoWayBack<G> : string,
		words: G,
		more?: Look & Looks<T> & Sets<T, All> & Typing,
	): Piece<P>;
}
