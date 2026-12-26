import type * as AtomRef from "effect/reactivity/AtomRef";
import { useCallback, useLayoutEffect } from "react";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
import { type AttachmentList, keptList } from "#client/attachmentList.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

export type Attachments = Readonly<Record<string, { readonly attached: AtomRef.AtomRef<AttachmentList> }>>;

// With `keepText`, her unsaved text stays when she leaves the form, and is there again when she comes back.
// Files follow that text, so only a form that keeps its text takes them.
export type KeepOption =
	{ readonly attachments?: undefined; readonly keepText?: boolean } | { readonly attachments: Attachments; readonly keepText: true };

// Names the lists by the draft and not by what the screen shows, because a form that is left ends after the next record is on the screen.
export function useKeptAttachments(
	attachments: Attachments | undefined,
	draft: PersistedDraftConfig | undefined,
): (of: PersistedDraftConfig | undefined) => () => readonly AttachmentList[] {
	const latest = useLatestCallback(() => Object.entries(attachments ?? {}));
	const { key, session } = draft ?? {};
	useLayoutEffect(() => {
		if (key === undefined || session === undefined) {
			return;
		}
		for (const [name, { attached }] of latest()) {
			attached.set(keptList(session, key, name));
		}
	}, [key, latest, session]);
	return useCallback(
		(of) => () => latest().map(([name, { attached }]) => (of?.session === undefined ? attached.value : keptList(of.session, of.key, name))),
		[latest],
	);
}
