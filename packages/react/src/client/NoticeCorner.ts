import { useAtomValue } from "@effect/atom-react";
import { createElement, type ReactNode, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Notice } from "#client/notices.ts";
import type { NoticeEntry } from "#noticeEntry.ts";
import type { noticeStore } from "#noticeStore.ts";

function Entry({ entry, render }: { readonly entry: NoticeEntry; readonly render: (notice: Notice) => ReactNode }) {
	const result = useAtomValue(entry.status);
	return render({
		about: entry.about,
		action: entry.action === undefined ? undefined : { ...entry.action, pending: result.waiting, result },
		dismiss: entry.dismiss,
		id: entry.id,
		kind: entry.kind,
		message: entry.message,
	});
}
function neverChanges() {
	return () => undefined;
}
interface NoticeCornerProps {
	readonly className: string | undefined;
	readonly render: (notice: Notice) => ReactNode;
	readonly store: ReturnType<typeof noticeStore>;
}
// It is there before the first notice, because a sheet that opens hides the rest of the page from screen readers, but no live region.
export function NoticeCorner({ className, render, store }: NoticeCornerProps) {
	const entries = useAtomValue(store.entries);
	// React cannot take over a page that the server sent while a portal is in it.
	const drawn = useSyncExternalStore(
		neverChanges,
		() => true,
		() => false,
	);
	if (!drawn) {
		return null;
	}
	return createPortal(
		createElement(
			"div",
			{ "aria-live": "polite", className, ref: store.placeIn },
			entries.map((entry) => createElement(Entry, { entry, key: entry.id, render })),
		),
		document.body,
	);
}
