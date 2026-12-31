import type { NoticeView } from "#ui/noticeView.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";

export interface NoticeOptions {
	// The class that says where on the page they are.
	readonly place?: string;
	readonly view?: NoticeView;
	// What one says of a failure that is no refusal, where the app has better words than platform.
	readonly words?: UnexpectedWords;
}
