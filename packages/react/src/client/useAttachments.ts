import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRef from "effect/reactivity/AtomRef";
import { useState } from "react";
import { useRefValue } from "@shivaedev/form/useRefValue.ts";
import { attachmentList, type Prepare } from "#client/attachmentList.ts";
import { useAction } from "#client/resultState.ts";

function start() {
	const attached = AtomRef.make(attachmentList());
	return {
		attached,
		attaching: Atom.fn<{ readonly files: readonly Blob[]; readonly prepare: Prepare }>()(
			({ files, prepare }) => Effect.suspend(() => attached.value.add(files, prepare)),
			{ concurrent: true },
		),
		files: Effect.sync(() => attached.value.held.value),
	};
}

// Files that somebody adds to a form. Pass the result to the form as one of its `attachments`, and they stay with its text.
export function useAttachments(prepare: Prepare = Effect.succeed) {
	const [{ attached, attaching, files }] = useState(start);
	const chosen = useRefValue(useRefValue(attached).held);
	const { cause, dispatch } = useAction(attaching);
	return {
		add: (added: readonly Blob[]) => dispatch({ files: added, prepare }),
		attached,
		cause,
		chosen,
		clear: () => attached.value.clear(),
		files,
		remove: (key: number) => attached.value.remove(key),
	};
}
