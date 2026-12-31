import type { SaidOf } from "#ui/AnswersShown.ts";

type Values = Readonly<Record<string, unknown>>;

// A title or a description that is made of the answers says nothing before they are there.
export function saidOf<TProps extends object>(words: SaidOf<TProps> | undefined, values: Values | null, given: TProps): string | undefined {
	if (typeof words !== "function") {
		return words;
	}
	return values === null ? undefined : words({ ...given, ...values });
}
