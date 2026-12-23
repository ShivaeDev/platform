import { Effect, Option, type Scope, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { untilReflected } from "#commandSignal.ts";
import { forSubject } from "#forSubject.ts";
import { type Page, sentence } from "#test/notes/page.ts";

interface Call {
	readonly for?: string;
	readonly naming?: string;
}

function serializationKey(atom: Atom.Atom<unknown>) {
	return Atom.isSerializable(atom) ? atom[Atom.SerializableTypeId].key : "not serializable";
}

export function journalVerbs(person: string, page: Effect.Effect<Page, unknown, Scope.Scope>, tell: (line: string) => void) {
	function bound(journal: Page["journal"], account: string | undefined) {
		return account === undefined ? journal : forSubject(journal, account);
	}
	return {
		journalKeys: () =>
			Effect.map(page, ({ journal }) => {
				const [first, second] = [forSubject(journal, "alice"), forSubject(journal, "alice")];
				return {
					"alice's journal named in the call": serializationKey(journal.entries.query(undefined, { serializationKey: "journal", subject: "alice" })),
					"alice's journal through her binding": serializationKey(
						forSubject(journal, "alice").entries.query(undefined, { serializationKey: "journal" }),
					),
					"her own journal": serializationKey(journal.entries.query(undefined, { serializationKey: "journal" })),
					"the write of a second binding": first.write.run === second.write.run ? "the same" : "another",
				};
			}),
		journalOwner: (account: string) =>
			answered(
				Effect.flatMap(page, ({ journal, run }) =>
					run(
						Effect.map(
							Stream.runHead(forSubject(journal, account).owner.run(undefined)),
							Option.getOrElse(() => "nobody"),
						),
					),
				),
				sentence,
			),
		writesInJournal: (entry: string, call: Call = {}) => {
			const whose = call.for === undefined ? "her own journal" : `the journal bound to ${call.for}`;
			tell(`${person} writes "${entry}" in ${whose}${call.naming === undefined ? "" : `, in a call that names ${call.naming}`}`);
			return answered(
				Effect.flatMap(page, ({ journal, run }) =>
					Effect.as(
						run(untilReflected(bound(journal, call.for).write.run({ entry }, call.naming === undefined ? {} : { subject: call.naming }))),
						"done",
					),
				),
				sentence,
			);
		},
	};
}
