import { useEffect, useMemo, useRef } from "react";
import { type DraftSession, draftSession } from "@shivaedev/form/draftSession.ts";

export function useDraftOwner(id: string | undefined): DraftSession | undefined {
	const current = useMemo(() => (id === undefined ? undefined : draftSession(id)), [id]);
	const shownRef = useRef(current);
	useEffect(() => {
		if (shownRef.current !== current) {
			shownRef.current?.drop();
			shownRef.current = current;
		}
	}, [current]);
	return current;
}
