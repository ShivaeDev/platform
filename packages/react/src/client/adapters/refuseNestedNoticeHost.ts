import type { ReactNode } from "react";
import type { noticeStore } from "#noticeStore.ts";

// Every command reports to the nearest host, so a second one would split an app's notices between two places on the page.
export function refuseNestedNoticeHost(outer: ReturnType<typeof noticeStore<ReactNode>> | undefined): void {
	if (outer !== undefined) {
		throw new Error(
			"A NoticeHost is mounted inside another NoticeHost; an app mounts one, as SessionApp's notices, which covers every page, so remove the one in the shell.",
		);
	}
}
