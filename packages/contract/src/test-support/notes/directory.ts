import { Effect, Option } from "effect";
import type { Viewer } from "#readPolicy.ts";
import { type Roster, RosterUnavailable } from "#test/notes/Roster.ts";

export interface Directory {
	readonly admins: Set<string>;
	readonly asked: string[];
	readonly guests: Map<string, Set<string>>;
	up: boolean;
}

export function emptyDirectory(): Directory {
	return { admins: new Set(), asked: [], guests: new Map(), up: true };
}

export function rosterOf(directory: Directory): Roster["Service"] {
	function decided(viewer: Option.Option<Viewer>, about: string, allows: (person: string) => boolean) {
		return Effect.suspend(() => {
			directory.asked.push(`may ${Option.match(viewer, { onNone: () => "a visitor", onSome: ({ id }) => id })} read ${about}?`);
			return directory.up ? Effect.succeed(Option.exists(viewer, ({ id }) => allows(id))) : Effect.fail(new RosterUnavailable());
		});
	}
	return {
		isAdmin: (viewer) => decided(viewer, "every note", (person) => directory.admins.has(person)),
		mayRead: (owner, viewer) =>
			decided(viewer, `${owner}'s notes`, (person) => person === owner || directory.guests.get(owner)?.has(person) === true),
	};
}
