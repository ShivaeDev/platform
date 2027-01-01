import type { Values } from "#ui/schema/Plan.ts";
import type { FormProps } from "#ui/state/FormProps.ts";
import type { FormState } from "#ui/state/form.ts";
import type { FormRules } from "#ui/state/formRules.ts";

// What is theirs already. The page may still tell what stood there before a save, or already what a save made of it whose answer is on its way or
// got lost.
export function ownAt(rules: FormRules, state: FormState, props: FormProps, drafts: Values) {
	const given = rules.reading({ ...state, lastSaved: {}, typed: {} }, props).drafts;
	const saved = rules.reading({ ...state, typed: {} }, props).drafts;
	const arrived = state.sent?.typed ?? (state.refused?.message === "" ? drafts : {});
	return (path: string) => [given, saved, arrived].map((values) => values[path]);
}
