import type { View } from "effect/ui";
import type { ForSignedIn } from "#ui/needs.ts";

// A part of a page for everybody that offers what needs a session only once it has read that somebody is signed in.
// TypeScript cannot follow that.
export function checksSession<Msg, R>(part: View.Content<Msg, R>): View.Content<Msg, Exclude<R, ForSignedIn>>;
export function checksSession(part: unknown): unknown {
	return part;
}
