import { Effect, Result } from "effect";
import { TestClock } from "effect/testing";
import { accountVerbs } from "#test/sign-in-policy/accountVerbs.ts";
import { type RequestAnswer, requestFailures, revocationOf, type SignInAnswer, signInRefusals } from "#test/sign-in-policy/answers.ts";
import { configurationVerbs } from "#test/sign-in-policy/configurationVerbs.ts";
import { ORGANIZATION } from "#test/sign-in-policy/fakeGitHub.ts";
import { emailSignUp, gitHubSignIn } from "#test/sign-in-policy/flows.ts";
import { policyHost } from "#test/sign-in-policy/host.ts";
import { type Engine, host, nameOf, type Person, people, RECHECK_INTERVAL } from "#test/sign-in-policy/model.ts";
import { requestWork } from "#test/sign-in-policy/requestWork.ts";

const signIn = Effect.fnUntraced(function* (engine: Engine, person: Person, device: string): Effect.fn.Return<SignInAnswer> {
	const result = yield* Effect.promise(() => gitHubSignIn(host(engine).baseUrl, people[person], device));
	if (result.signedIn) {
		engine.cookies.set(person, result.cookie);
	}
	return result.signedIn ? "signed in" : (signInRefusals.get(result.error) ?? `failed: ${result.error ?? "no error"}`);
});

export function policyVerbs(engine: Engine, tell: (line: string) => void) {
	engine.github.narrate(tell);
	return {
		...configurationVerbs(engine, () => policyHost(engine.env, engine.policy, engine.app), tell),
		...requestWork(engine.app.policy, engine.cookies, () => host(engine), tell),
		...accountVerbs(() => host(engine), engine.cookies, tell),
		cancelledSignInPolicy: () => engine.app.policy.waitForInterruption.pipe(Effect.as("interrupted")),
		cancelSignIn: (person: Person) => {
			tell(`${person} cancels a GitHub sign-in while its policy check is waiting`);
			return engine.app.policy.cancel(Effect.tryPromise((signal) => gitHubSignIn(host(engine).baseUrl, people[person], "browser", signal)));
		},
		leaveOrganization: (person: Person) =>
			Effect.sync(() => {
				tell(`${person} leaves the ${ORGANIZATION} organization on GitHub`);
				const account = engine.accounts.get(people[person]);
				if (account === undefined) {
					throw new Error(`No GitHub account for ${person}`);
				}
				account.member = false;
			}),
		recheckIntervalPasses: () => {
			tell(`the ${RECHECK_INTERVAL} recheck interval passes`);
			return TestClock.adjust(RECHECK_INTERVAL);
		},
		remove: (...removed: Person[]) =>
			Effect.sync(() => {
				tell(`the operator removes ${removed.join(" and ")} from AUTH_ALLOWED_ACCOUNTS`);
				const entries = new Set((engine.env.AUTH_ALLOWED_ACCOUNTS ?? "").split(","));
				for (const person of removed) {
					entries.delete(`github:${people[person]}`);
				}
				engine.env.AUTH_ALLOWED_ACCOUNTS = [...entries].join(",");
			}),
		request: (person: Person) =>
			Effect.gen(function* () {
				tell(`${person} makes an authenticated request over native RPC`);
				const result = yield* host(engine).whoami(engine.cookies.get(person) ?? "");
				if (Result.isSuccess(result)) {
					return "ok" satisfies RequestAnswer;
				}
				const tag = result.failure._tag;
				return requestFailures.get(tag) ?? (`failed: ${tag}` satisfies RequestAnswer);
			}),
		revoke: () => {
			tell("the operator revokes the sessions the current policy no longer admits");
			return Effect.map(Effect.exit(host(engine).revokeUnadmitted), revocationOf);
		},
		sessionHolders: () => {
			tell("read the users who still hold a stored session");
			return Effect.promise(async () => (await host(engine).sessionHolders()).map(nameOf));
		},
		signIn: (person: Person) => {
			tell(`${person} signs in with GitHub account ${people[person]}`);
			return signIn(engine, person, "browser");
		},
		signUpWithEmail: (person: string) =>
			Effect.promise(async () => {
				tell(`${person} signs up with an email and password`);
				const { code, ok } = await emailSignUp(host(engine).baseUrl, `${person}@example.test`);
				if (ok) {
					return "signed up";
				}
				return code === "sign_in_refused" ? "refused" : `failed: ${code ?? "no code"}`;
			}),
		storedSessions: (person: Person | "dana") => {
			tell(`read the devices of ${person}'s stored sessions`);
			return Effect.promise(() => host(engine).sessionDevices(person === "dana" ? "dana@example.test" : `${person}@github.test`));
		},
		storedUsers: () => {
			tell("read the stored users");
			return Effect.promise(async () => (await host(engine).storedUsers()).map(nameOf));
		},
	};
}
