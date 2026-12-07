import { Data } from "effect";

// The reason is answered to the sender, so it is application text, never payload data the application did not choose to show.
export class WebhookIgnored extends Data.TaggedClass("WebhookIgnored")<{
	readonly reason: string;
}> {}
