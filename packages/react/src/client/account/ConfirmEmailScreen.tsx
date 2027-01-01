import { RegistryContext } from "@effect/atom-react";
import { useRouter } from "@tanstack/react-router";
import { Cause, Option, Predicate, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { type ComponentType, type ReactNode, useEffect } from "react";
import { returnPath } from "@shivaedev/client/returnPath.ts";
import { ConfirmEmail } from "#client/account/ConfirmEmail.tsx";
import { useConfirmation } from "#client/account/useConfirmation.ts";
import { SIGN_IN } from "#client/invitedPage.ts";
import type { RegisteredSession, SessionAuth } from "#client/module.ts";
import { useAuth } from "#client/useAuth.ts";
import { useOwnerRegistry } from "#client/useOwnerRegistry.ts";

export type ConfirmEmailFrame = ComponentType<{ readonly children: ReactNode; readonly description: string; readonly title: string }>;

export interface ConfirmEmailSearch {
	readonly "callbackURL"?: string | undefined;
	readonly step?: string | undefined;
	readonly token?: string | undefined;
}

interface ConfirmEmailScreenProps {
	readonly frame: ConfirmEmailFrame;
	readonly search: ConfirmEmailSearch;
	readonly session: RegisteredSession | undefined;
}

type Stage = "approved" | "checking" | "confirmed" | "foreign" | "signIn" | "spent" | "unanswered";

const WORDS: Readonly<Record<Stage, { readonly description: string; readonly title: string }>> = {
	approved: { description: "Now open the link we sent to your new address.", title: "Change approved" },
	checking: { description: "One moment.", title: "Confirming your email…" },
	confirmed: { description: "One moment.", title: "Confirming your email…" },
	foreign: { description: "Sign out of this account first. Then open the link again.", title: "This link is for another account" },
	signIn: {
		description: "If you don't have an account here, close this page. Changing your email? Sign in with the old one.",
		title: "Sign in to confirm your email",
	},
	spent: { description: "This link has expired or was already used.", title: "This link doesn't work anymore" },
	unanswered: { description: "The server did not answer. Your link still works.", title: "We couldn't confirm your email" },
};

const decodeUnconfirmed = Schema.decodeUnknownOption(
	Schema.Struct({ user: Schema.Struct({ email: Schema.String, emailVerified: Schema.Literal(false) }) }),
);

const isForAnotherAccount = Schema.is(Schema.Struct({ code: Schema.Literal("INVALID_USER") }));
const needsSignIn = Schema.is(Schema.Struct({ code: Schema.Literal("SIGN_IN_TO_CONFIRM") }));

function stageOf(result: AsyncResult.AsyncResult<unknown, unknown>, token: string, approves: boolean): Stage {
	if (token === "") {
		return "spent";
	}
	if (result.waiting || AsyncResult.isInitial(result)) {
		return "checking";
	}
	if (AsyncResult.isSuccess(result)) {
		return approves ? "approved" : "confirmed";
	}
	const failure = Cause.findErrorOption(result.cause);
	if (Option.exists(failure, isForAnotherAccount)) {
		return "foreign";
	}
	if (Option.exists(failure, needsSignIn)) {
		return "signIn";
	}
	const again = Option.exists(failure, Predicate.or(Predicate.isTagged("AuthUnavailable"), Predicate.isTagged("TooManyRequests")));
	return again ? "unanswered" : "spent";
}

export function ConfirmEmailScreen(props: ConfirmEmailScreenProps) {
	return (
		<RegistryContext.Provider value={useOwnerRegistry()}>
			<Confirmation {...props} />
		</RegistryContext.Provider>
	);
}

function Confirmation({ frame: Frame, search, session }: ConfirmEmailScreenProps) {
	const { "callbackURL": callback = "/", step, token = "" } = search;
	const { history } = useRouter();
	const next = returnPath(callback, window.location.href);
	const approves = step === "approve";
	const { confirm: handleRetry, forget, result } = useConfirmation({ approves, session, token });
	const stage = stageOf(result, token, approves);
	useEffect(() => {
		if (stage === "confirmed") {
			history.replace(next);
		}
	}, [history, next, stage]);
	function handleContinue() {
		history.replace(next);
	}
	function handleSignIn() {
		forget();
		history.push(`${SIGN_IN}?${new URLSearchParams({ returnTo: history.location.href })}`);
	}
	const ways: Readonly<Record<Stage, ReactNode>> = {
		approved: <Way onPress={handleContinue}>Continue</Way>,
		checking: null,
		confirmed: null,
		foreign: <Way onPress={handleContinue}>Continue</Way>,
		signIn: <Way onPress={handleSignIn}>Sign in</Way>,
		spent: <Spent next={next} onContinue={handleContinue} session={session} />,
		unanswered: <Way onPress={handleRetry}>Try again</Way>,
	};
	return (
		<div aria-busy={ways[stage] === null} className="contents">
			<Frame {...WORDS[stage]}>{ways[stage]}</Frame>
		</div>
	);
}

interface SpentProps {
	readonly next: string;
	readonly onContinue: () => void;
	readonly session: RegisteredSession | undefined;
}

function Spent({ next, onContinue, session }: SpentProps) {
	const { sendConfirmation }: SessionAuth = useAuth();
	const unconfirmed = Option.getOrUndefined(decodeUnconfirmed(session));
	if (unconfirmed === undefined || sendConfirmation === undefined) {
		return <Way onPress={onContinue}>Continue</Way>;
	}
	return <ConfirmEmail email={unconfirmed.user.email} next={next} send={sendConfirmation} />;
}

function Way({ children, onPress }: { readonly children: string; readonly onPress: () => void }) {
	return (
		<button className="bg-primary text-primary-foreground min-h-11 w-full cursor-pointer rounded-md px-4 font-medium" onClick={onPress} type="button">
			{children}
		</button>
	);
}
