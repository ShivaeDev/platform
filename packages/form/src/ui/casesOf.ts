import type { CaseContents, CaseViews } from "#ui/types/caseViews.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";

// The words and fields of every case of this union, for wherever a schema asks for one of them or for a list of them.
export function casesOf<S extends Fields[string], const C extends CaseContents<S>>(
	_schema: S,
	cases: CaseViews<S, C, never>,
): CaseViews<S, C, never> {
	return cases;
}
