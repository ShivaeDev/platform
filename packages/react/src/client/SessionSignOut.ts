import { useAtomValue } from "@effect/atom-react";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { type ReactNode, useEffect, useState } from "react";

export function SessionSignOut({
	action,
	children,
	drop,
	end,
}: {
	readonly action: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
	readonly children?: ReactNode;
	readonly drop: () => void;
	readonly end: () => void;
}): ReactNode {
	const result = useAtomValue(action);
	// A session remounted after an earlier sign-out still reads that success, so only a sign-out this session saw start can end it.
	const [started, start] = useState(false);
	const signing = result.waiting || (started && !AsyncResult.isFailure(result));
	if (started !== signing) {
		start(signing);
	}
	const signedOut = signing && !result.waiting && AsyncResult.isSuccess(result);
	useEffect(() => {
		if (signedOut) {
			drop();
			// The server's answer to a sign-out already says that nobody is signed in.
			end();
		}
	}, [signedOut, drop, end]);
	return signedOut ? null : children;
}
