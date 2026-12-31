import { Context } from "effect";

export interface ListedNews {
	readonly detail: string | undefined;
	readonly kind: string;
	readonly label: string;
	// It never makes a sound, so nobody has to silence it.
	readonly quiet: boolean;
	readonly sound: string | undefined;
	readonly startsOff: boolean;
}

// The kinds of news that the app named, in its order, for the operations that its phones call.
export class PushNews extends Context.Service<PushNews, readonly ListedNews[]>()("@shivaedev/push/PushNews") {}
