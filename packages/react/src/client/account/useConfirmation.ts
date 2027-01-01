import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { Effect, Layer } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { useContext, useEffect } from "react";
import type { AtomServices } from "@shivaedev/client/AtomServices.ts";
import { landingNotice } from "#client/landingNotice.ts";
import type { RegisteredSession, SessionAuth } from "#client/module.ts";
import { NoticeContext } from "#client/NoticeContext.ts";
import { RecheckContext } from "#client/RecheckContext.ts";
import { useAuth } from "#client/useAuth.ts";
import { useLatestCallback } from "#useLatestCallback.ts";

const runtime = Atom.runtime(Layer.empty);
const CONFIRMED = { message: "Email confirmed" };

// A link works once, so its answer is kept under its token: neither the page that a new session mounts nor somebody who leaves early
// sends it again or loses it.
const confirmations = Atom.family((_token: string) =>
	Atom.keepAlive(runtime.fn<Effect.Effect<unknown, unknown, AtomServices<never>>>()((confirming) => confirming)),
);

interface ConfirmationOptions {
	readonly approves: boolean;
	readonly session: RegisteredSession | undefined;
	readonly token: string;
}

export function useConfirmation({ approves, session, token }: ConfirmationOptions) {
	const { confirmEmail }: SessionAuth = useAuth();
	const { answer } = useContext(RecheckContext);
	const notices = useContext(NoticeContext);
	const registry = useContext(RegistryContext);
	const confirmation = confirmations(token);
	const result = useAtomValue(confirmation);
	// A new session brings a new notice host, which shows the notice that waits for it. Without one, the host that is there shows it.
	const landing = Effect.gen(function* () {
		registry.set(landingNotice, CONFIRMED);
		const now = yield* Effect.orElseSucceed(answer, () => session);
		if (now?.user.id === session?.user.id) {
			registry.set(landingNotice, undefined);
			notices?.publish(CONFIRMED, "success");
		}
	});
	function confirm() {
		const confirming = confirmEmail?.run({ token }) ?? Effect.die(new Error("The app's auth has no confirmEmail"));
		registry.set(confirmation, Effect.andThen(confirming, approves ? Effect.void : landing));
	}
	function forget() {
		registry.set(confirmation, Atom.Reset);
	}
	const latest = useLatestCallback(() => confirm());
	useEffect(() => {
		const asked = registry.get(confirmation);
		if (token !== "" && AsyncResult.isInitial(asked) && !asked.waiting) {
			latest();
		}
	}, [confirmation, latest, registry, token]);
	return { confirm, forget, result };
}
