import { useState } from "react";

// Keeps the cursors of the pages somebody went through: `at` goes into the query, and `paging` into the Pager.
export function usePages<A>(onChange?: () => void) {
	const [cursors, setCursors] = useState<readonly A[]>([]);
	const cursor = cursors.at(-1);
	return {
		at: cursor === undefined ? {} : { cursor },
		paging: {
			change: (next: readonly A[]) => {
				setCursors(next);
				onChange?.();
			},
			cursors,
		},
	};
}
