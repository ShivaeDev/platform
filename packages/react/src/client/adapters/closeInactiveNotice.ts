import type { noticeStore } from "#noticeStore.ts";

export function closeInactiveNotice(store: ReturnType<typeof noticeStore>): void {
	store.active = false;
	queueMicrotask(() => {
		if (!store.active) {
			store.close();
		}
	});
}
