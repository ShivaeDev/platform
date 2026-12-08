import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import type { noticeStore } from "#noticeStore.ts";

// Every command reports to the nearest host, so a second one would split an app's notices between two places on the page.
// React's prerender leaves a provider's value behind in the realm when it passes a Suspense boundary, so a store of another
// registry is what a build left over, such as before the bundle hydrates the page it prerendered, not a host above this one.
export function refuseNestedNoticeHost(outer: ReturnType<typeof noticeStore<ReactNode>> | undefined, registry: AtomRegistry.AtomRegistry): void {
	if (outer?.registry === registry) {
		throw new Error(
			"A NoticeHost is mounted inside another NoticeHost; an app mounts one, as SessionApp's notices, which covers every page, so remove the one in the shell.",
		);
	}
}
