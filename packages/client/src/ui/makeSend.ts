import { Cause, Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { sentFrom } from "#adapters/sentFrom.ts";
import { NO_CONNECTION } from "#ui/connectionNotice.ts";
import { FailureReport } from "#ui/FailureReport.ts";
import type { By, Flight } from "#ui/Flight.ts";
import { Notices } from "#ui/Notices.ts";
import type { Notice, Sending } from "#ui/Sending.ts";
import type { Serve } from "#ui/Serve.ts";
import { saidAfter } from "#ui/says.ts";
import { wayOf } from "#ui/sendWays.ts";
import { forgetSent, onItsWay } from "#ui/sentNow.ts";
import { type ToldFailure, toldFailure, type UnexpectedWords } from "#ui/toldFailure.ts";
import { unreadOnes } from "#ui/unreadOnes.ts";
import { isAboutTheSame, isSame, isSettledBy, unsentOnes } from "#ui/unsent.ts";

export const makeSend = Effect.fnUntraced(function* (words: UnexpectedWords, served: Serve) {
	const registry = yield* AtomRegistry.AtomRegistry;
	let closed = false;
	yield* Effect.addFinalizer(() =>
		Effect.sync(() => {
			closed = true;
			forgetSent(registry);
		}),
	);
	const pages = { isClosed: () => closed, registry };
	const notices = yield* Notices;
	const reports = yield* FailureReport;
	const refused = new Map<string, Sending>();
	const unsent = unsentOnes();
	const retrying = new Set<string>();
	const flying = new Set<Flight>();
	const below = unreadOnes();
	let actions = 0;

	// What was never sent stays until its own input went through, or a drink that was not saved would look saved as soon as the next one is.
	function forgets(which: (sending: Sending) => boolean) {
		const empty = unsent.forget(which).filter((id) => !retrying.has(id));
		return Effect.forEach(empty, notices.close, { discard: true });
	}
	function offersRetry(id: string, message: string): Effect.Effect<void> {
		return retrying.has(id) ? Effect.void : notices.post({ button: { label: "Try again", run: retries(id, message) }, id, kind: "failure", message });
	}
	const retries = Effect.fnUntraced(function* (id: string, message: string) {
		retrying.add(id);
		yield* Effect.forEach(unsent.in(id), ({ sender, sending }) => Effect.exit(send({ ...sending, control: undefined }, { sender })), {
			concurrency: "unbounded",
			discard: true,
		}).pipe(Effect.ensuring(Effect.sync(() => retrying.delete(id))));
		yield* unsent.in(id).length > 0 ? offersRetry(id, message) : notices.close(id);
	});
	function says({ around, command, news }: Sending, { action, message }: Notice) {
		const kind = news === undefined ? "success" : "news";
		if (action === undefined || "href" in action) {
			return notices.post({ button: action, id: news === undefined ? `${command}: ${message}` : command, kind, message });
		}
		actions += 1;
		const notice = news === undefined ? `${command} #${actions}` : command;
		const { sends } = action.runs;
		const undoes = Effect.flatMap(wayOf(sends.way), (way) => send({ ...way, ...sends, around }, { notice, sender: { gone: false } }));
		return notices.post({ button: { label: action.label, run: Effect.ignoreCause(undoes) }, id: notice, kind, message });
	}
	function isLeftToTheCorner({ control }: Sending, { sender }: By, { kind, message }: ToldFailure, unread: Effect.Effect<void>) {
		const elsewhere = sender.gone || control === undefined || (!control.asks && kind !== "refused");
		control?.hears({ elsewhere, unread, words: message });
		return elsewhere;
	}
	const cornerTells = Effect.fnUntraced(function* (sending: Sending, { sender }: By, { id, kind, message, unreachable }: ToldFailure) {
		if (unreachable) {
			yield* notices.close(NO_CONNECTION);
		}
		if (kind !== "unsent") {
			refused.set(id, sending);
			return yield* notices.post({ button: kind === "outdated" ? "newerPage" : undefined, id, kind: "failure", message });
		}
		if (!(notices.isOpen(id) || retrying.has(id))) {
			unsent.clear(id);
		}
		unsent.add(id, { sender, sending });
		return yield* offersRetry(id, message);
	});
	// Whoever has answered anew meanwhile needs no older answer, and its Try again would take the place of the newer one.
	const fails = Effect.fnUntraced(function* ({ overtaken, sending }: Flight, by: By, cause: Cause.Cause<unknown>) {
		yield* forgets((each) => isSame(each, sending));
		if (Cause.hasInterruptsOnly(cause)) {
			return;
		}
		yield* reports(cause);
		const told = overtaken ? undefined : toldFailure(cause, sending, by.sender.gone, words);
		if (by.notice !== undefined && notices.isOpen(by.notice)) {
			if (told === undefined) {
				return yield* notices.close(by.notice);
			}
			refused.set(by.notice, sending);
			return yield* notices.failed(by.notice, told.message);
		}
		if (told !== undefined) {
			const unread = below.add(sending, cornerTells(sending, by, told));
			by.sender.unheard = unread;
			yield* isLeftToTheCorner(sending, by, told, unread) ? unread : Effect.void;
		}
	});
	const succeeds = Effect.fnUntraced(function* (sending: Sending, { notice }: By, settled: readonly string[], value: unknown) {
		yield* forgets((each) => isSame(each, sending));
		for (const id of notice === undefined ? settled : [...settled, notice]) {
			refused.delete(id);
			yield* notices.close(id);
		}
		sending.succeeds?.(value);
		const said = yield* saidAfter(sending, value, reports);
		if (said !== undefined) {
			yield* says(sending, said);
		}
	});
	function send(sending: Sending, by: By): Effect.Effect<unknown, Cause.Cause<unknown>> {
		return Effect.suspend(() => {
			const { around, command, input, inputOf, news, run } = sending;
			if (news !== undefined) {
				return news === null ? notices.close(command) : says(sending, news);
			}
			const settled = [...refused].filter(([, each]) => isSettledBy(each, sending)).map(([id]) => id);
			below.forget((each) => isSettledBy(each, sending));
			const flight: Flight = { overtaken: false, sending };
			function isOlder(each: Sending) {
				return isAboutTheSame(each, sending) && !isSame(each, sending);
			}
			for (const each of flying) {
				each.overtaken ||= isOlder(each.sending);
			}
			flying.add(flight);
			return forgets(isOlder).pipe(
				Effect.andThen(
					onItsWay(pages, { command, input: inputOf?.(input) ?? input }, (alsoSends) =>
						sentFrom(around, served(Effect.suspend(() => run(input, alsoSends)))),
					),
				),
				Effect.sandbox,
				Effect.tapError((cause) => fails(flight, by, cause)),
				Effect.tap((value) => succeeds(sending, by, settled, value)),
				Effect.ensuring(Effect.sync(() => flying.delete(flight))),
			);
		});
	}
	return send;
});
