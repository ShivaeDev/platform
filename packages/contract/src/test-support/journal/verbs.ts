import { Effect, Option, type Scope, Stream } from "effect";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { untilReflected } from "#commandSignal.ts";
import { forSubject } from "#forSubject.ts";
import { type Page, sentence } from "#test/notes/page.ts";

interface Call {
	readonly for?: string;
	readonly naming?: string;
}

export function journalVerbs(person: string, page: Effect.Effect<Page, unknown, Scope.Scope>, tell: (line: string) => void) {
	function bound(journal: Page["journal"], account: string | undefined) {
		return account === undefined ? journal : forSubject(journal, account);
	}
	return {
		bindsTwice: (account: string) => {
			tell(`${person}'s page binds ${account}'s journal, and binds it again on its next render`);
			return Effect.map(page, ({ journal }) => {
				const [first, second] = [forSubject(journal, account), forSubject(journal, account)];
				return first.write.run === second.write.run ? "the same write action" : "another write action";
			});
		},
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
