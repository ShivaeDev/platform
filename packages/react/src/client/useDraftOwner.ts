import type { Layer } from "effect";
import { useCallback, useEffect, useState } from "react";
import { clearDrafts, type DraftSession, draftSession } from "@shivaedev/client/adapters/draftSession.ts";
import { openDrafts } from "@shivaedev/client/adapters/openDrafts.ts";

export interface DraftOwner {
	readonly current: DraftSession | undefined;
	readonly drop: () => void;
}

export function useDraftOwner(device: Layer.Layer<never>, id: string | undefined, pending: boolean): DraftOwner {
	const [drafts] = useState(() => openDrafts(device));
	function sessionOf(owner: string | undefined) {
		return owner === undefined ? undefined : draftSession(owner, drafts);
	}
	const [current, hold] = useState(() => sessionOf(id));
	if (current?.id !== id) {
		hold(sessionOf(id));
	}
	useEffect(() => {
		// While nobody knows yet who is signed in, every draft stays.
		if (pending) {
			return;
		}
		if (current === undefined) {
			clearDrafts(drafts);
		} else {
			current.sweep();
		}
	}, [current, drafts, pending]);
	return { current, drop: useCallback(() => current?.drop(), [current]) };
}
