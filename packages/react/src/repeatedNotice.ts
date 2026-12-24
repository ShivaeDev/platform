import type { NoticeAction, NoticeEntry, NoticeKind } from "#noticeEntry.ts";
import type { NoticeDescriptor } from "#noticeTypes.ts";

// Each action belongs to what its own notice reports, so only a notice without one gives way to its repetition.
export function repeatedNotice(
	shown: readonly NoticeEntry[],
	{ message }: Pick<NoticeDescriptor, "message">,
	kind: NoticeKind,
	action: NoticeAction | undefined,
) {
	return action === undefined ? shown.find((entry) => entry.action === undefined && entry.kind === kind && entry.message === message) : undefined;
}
