import { useEffect, useState } from "react";
import { useDelay } from "#client/useDelay.ts";

const NONE: ReadonlySet<never> = new Set();

// The ids stay a little longer than animate-arrived runs. They have to go, because a row that moves in the list starts its animation again.
export function useArrived<TId>(rows: readonly { readonly id: TId }[]): ReadonlySet<TId> {
	const [known, know] = useState<ReadonlySet<TId>>(() => new Set(rows.map(({ id }) => id)));
	const [arrived, show] = useState<ReadonlySet<TId>>(NONE);
	const { start } = useDelay("4 seconds");
	const news = rows.flatMap(({ id }) => (known.has(id) ? [] : [id]));
	if (news.length > 0) {
		know(new Set([...known, ...news]));
		show(new Set([...arrived, ...news]));
	}
	useEffect(() => {
		if (arrived.size > 0) {
			start(() => show(NONE));
		}
	}, [arrived, start]);
	return arrived;
}
