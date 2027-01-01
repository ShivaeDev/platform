import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Failure } from "@shivaedev/kit/Failure.ts";

export interface FailedPart<Msg> {
	readonly crash?: string | undefined;
	readonly heading?: string | undefined;
	readonly message: string;
	readonly retry?: Msg | undefined;
	readonly retrying: boolean;
	readonly retryLabel: string;
	// `false` for a part of a page that is there.
	readonly whole: boolean;
}

// Without `retry` another try brings the same answer.
export type FailureView = <Msg>(h: Html.H<Msg>, failed: FailedPart<Msg>) => View.Content<Msg>;

export const failureView: FailureView = (h, { message, ...failed }) => Failure(h, message, failed);
