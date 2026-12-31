import { Schema } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { socketIdentity } from "@shivaedev/contract/socketIdentity.ts";
import { remembered } from "#client/adapters/remembered.ts";

const kept = remembered("declined-news", Schema.fromJsonString(Schema.Record(Schema.String, Schema.Array(Schema.String))));

// The kinds of news that the person who is signed in did not want when this phone offered them. Everybody who signs in on it is asked.
export const declinedNews = Atom.writable<readonly string[], string>(
	(get) => {
		const person = get(socketIdentity);
		return person === undefined ? [] : (kept.readNow()?.[person] ?? []);
	},
	(context, kind) => {
		const person = context.get(socketIdentity);
		const kinds = [...context.get(declinedNews), kind];
		if (person !== undefined) {
			kept.writeNow({ ...kept.readNow(), [person]: kinds });
		}
		context.setSelf(kinds);
	},
);
