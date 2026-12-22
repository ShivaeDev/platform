import { Context, Data, type Effect, type Option } from "effect";
import type { Viewer } from "#readPolicy.ts";

export class RosterUnavailable extends Data.TaggedError("RosterUnavailable") {
	readonly isRetryable = true;
}

// The team's own directory of who may read what, kept outside the notes app.
export class Roster extends Context.Service<
	Roster,
	{
		readonly isAdmin: (viewer: Option.Option<Viewer>) => Effect.Effect<boolean, RosterUnavailable>;
		readonly mayRead: (owner: string, viewer: Option.Option<Viewer>) => Effect.Effect<boolean, RosterUnavailable>;
	}
>()("@shivaedev/contract/test/notes/Roster") {}
