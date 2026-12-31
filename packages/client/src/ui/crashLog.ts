import { Cause, Effect, Layer } from "effect";
import { MessageLog } from "effect/ui";
import { reportBrowserError } from "#adapters/browserErrors.ts";
import { nameCrash } from "#adapters/latestCrash.ts";

// Tells the host of every component that crashed, also of one deep in a page whose place just stays empty. A crash that a parent hands on
// to its own parent is the same error again and counts once.
export const crashLog = Layer.effect(
	MessageLog.MessageLog,
	Effect.map(MessageLog.MessageLog, (outer) => {
		let latest: unknown;
		const crashes: MessageLog.MessageLog = {
			enabled: true,
			record: (entry) => {
				if (entry._tag !== "Failed") {
					return;
				}
				const reason = Cause.squash(entry.cause);
				if (reason !== latest || entry.in !== "fallback") {
					reportBrowserError("error", reason, { id: nameCrash() });
				}
				latest = reason;
			},
		};
		return outer.enabled ? MessageLog.fanoutAll([outer, crashes]) : crashes;
	}),
);
