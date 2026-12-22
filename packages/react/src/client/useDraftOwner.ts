import { useEffect, useRef, useState } from "react";
import { type DraftSession, draftSession } from "@shivaedev/form/draftSession.ts";

function sessionOf(id: string | undefined) {
	return id === undefined ? undefined : draftSession(id);
}

export function useDraftOwner(id: string | undefined): DraftSession | undefined {
	const [current, hold] = useState(() => sessionOf(id));
	if (current?.id !== id) {
		hold(sessionOf(id));
	}
	const shownRef = useRef(current);
	useEffect(() => {
		if (shownRef.current !== current) {
			shownRef.current?.drop();
			shownRef.current = current;
		}
	}, [current]);
	return current;
}
