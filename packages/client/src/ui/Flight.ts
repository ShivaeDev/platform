import type { Sending } from "#ui/Sending.ts";
import type { Sender } from "#ui/unsent.ts";

export interface By {
	readonly notice?: string;
	readonly sender: Sender;
}

export interface Flight {
	overtaken: boolean;
	readonly sending: Sending;
}
