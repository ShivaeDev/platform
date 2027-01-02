import { Array, Predicate, Schema } from "effect";

// What tells two items apart. Yes or no doesn't: for "only one of them leads", return something for that one and `undefined` for the rest.
type Mark = bigint | number | object | string | null | undefined;

// Effect's `isUnique` for what stands in the items: no two may give the same answer, such as two lines for one product. An item that gives `null`
// or `undefined` may come as often as it likes. A form reads the constraint, as it does of `isUnique`, and offers no answer that is taken.
export function isUniqueBy<T>(by: (item: T) => Mark, annotations?: Schema.Annotations.Filter) {
	return Schema.makeFilter<readonly T[]>(
		(items) => {
			const answers = items.map((item) => by(item)).filter(Predicate.isNotNullish);
			return Array.dedupe(answers).length === answers.length;
		},
		{
			arbitraryConstraint: { uniqueBy: (item: T) => by(item) ?? Symbol("any number of these") },
			expected: "an array whose items differ",
			representation: { id: "@shivaedev/contract/isUniqueBy", payload: null },
			...annotations,
		},
	);
}
