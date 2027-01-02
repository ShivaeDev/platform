import { DateTime, Deferred, type Duration, Effect, Fiber, Predicate, Queue } from "effect";
import { type McpClient, McpProtocol } from "effect/ai";
import { TestClock } from "effect/testing";
import { assignRole } from "@shivaedev/identity/server/better-auth/assignRole.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type AccountChange, changeAccount, givePassword } from "#test/accountChanges.ts";
import { assistantOf } from "#test/assistantOf.ts";
import { alteredToken, BAD_TOKENS, grantOf, signedWith, strangersToken } from "#test/badToken.ts";
import { appClient, browserIdentity } from "#test/browserRpc.ts";
import { type Address, type Outage, startHost } from "#test/McpHost.ts";
import { callTool, connect, listTools, whoami } from "#test/mcpClient.ts";
import { personalTokenVerbs } from "#test/personalTokenVerbs.ts";
import { postgres, testDatabase } from "#test/postgres.ts";
import { refreshClient } from "#test/refreshClient.ts";
import { type ClientKind, type SignedInClient, signInClient } from "#test/signInClient.ts";
import type { Member } from "#test/team.ts";
import { Roles } from "#test/tools.ts";

const OLD_PASSWORD = "the-old-password";

type Codex = "Ada's Codex" | "Alice's Codex";
type Device = Codex | Member | "Alice's desktop app" | "Alice's old token" | "Alice's tablet";
type ForgedToken = "altered" | "for the grant of her tablet" | "made of three random parts" | "of one random word" | "signed by a stranger";
type BadToken = keyof typeof BAD_TOKENS | ForgedToken;

const startEngine = Effect.fnUntraced(function* (address: Address) {
	const host = yield* startHost(address);
	const reading: { call: Fiber.Fiber<unknown, unknown> | undefined } = { call: undefined };
	return {
		...host,
		clients: new Map<Device, McpClient.McpClient>(),
		reading,
		signedIn: new Map<Device, SignedInClient>(),
	};
});
type Engine = Effect.Success<ReturnType<typeof startEngine>>;

function held<A>(values: ReadonlyMap<Device, A>, device: Device) {
	const value = values.get(device);
	if (value === undefined) {
		throw new Error(`${device} has not connected yet`);
	}
	return value;
}

function bearer(token: string, scheme = "Bearer") {
	return { authorization: `${scheme} ${token}` };
}

const connects = Effect.fnUntraced(function* (engine: Engine, device: Device) {
	const { token } = held(engine.signedIn, device);
	const protocol = device.endsWith("Codex") ? McpProtocol.v2025_06_18 : McpProtocol.v2026_07_28;
	engine.clients.set(device, yield* connect(`${engine.baseUrl}/mcp`, bearer(token), protocol));
});

const signsIn = Effect.fnUntraced(function* (engine: Engine, person: Member, device: Device = person, kind?: ClientKind) {
	engine.signedIn.set(device, yield* signInClient(engine, person, kind));
});

function changesClaims(kind: BadToken): kind is keyof typeof BAD_TOKENS {
	return Object.hasOwn(BAD_TOKENS, kind);
}

const forgedToken = Effect.fnUntraced(function* (engine: Engine, token: string, kind: ForgedToken) {
	switch (kind) {
		case "altered":
			return yield* alteredToken(token, "Ada");
		case "for the grant of her tablet":
			return yield* signedWith(engine, token, { "grant_id": yield* grantOf(held(engine.signedIn, "Alice's tablet").token) });
		case "made of three random parts":
			return "not.a.token";
		case "of one random word":
			return "nonsense";
		case "signed by a stranger":
			return strangersToken(token);
	}
});

const badToken = Effect.fnUntraced(function* (engine: Engine, kind: BadToken) {
	const { token } = held(engine.signedIn, "Alice");
	return changesClaims(kind) ? yield* signedWith(engine, token, BAD_TOKENS[kind]) : yield* forgedToken(engine, token, kind);
});

const changesPassword = Effect.fnUntraced(function* (engine: Engine, person: Member, typed: string) {
	const { cookie } = engine.team[person];
	yield* givePassword(engine, person, OLD_PASSWORD);
	return yield* Effect.tryPromise(() =>
		engine.auth.api.changePassword({ body: { currentPassword: typed, newPassword: "a-new-password" }, headers: new Headers({ cookie }) }),
	).pipe(
		Effect.as("changed"),
		Effect.catchTag("UnknownError", ({ cause }) => Effect.succeed(String(cause))),
	);
});

const disconnects = Effect.fnUntraced(function* (engine: Engine, person: Member, clientId: string) {
	const rpc = yield* appClient(engine.baseUrl, { cookie: engine.team[person].cookie });
	yield* rpc("identity.connectedClients.disconnect", { clientId });
});

function appStory(address: Address) {
	return storyKit({
		around: <A, E, R>(effect: Effect.Effect<A, E, R>) => withIsolatedDatabase(withControlledDate(effect)),
		clock: DateTime.makeUnsafe("2026-01-01T00:00:00Z"),
		create: () => startEngine(address),
		inspect: (engine) => ({ clients: [...engine.signedIn.keys()], warnings: warnings(engine.logs) }),
		layer: postgres,
		name: "an app's MCP endpoint",
		runIf: testDatabase,
		stages: ["outages", "clients"],
		verbs: (engine, story) => ({
			...personalTokenVerbs(engine, story.tell),
			account: (person: Member, change: AccountChange) => {
				story.tell(`${change}: ${person}`);
				return changeAccount(engine, person, change);
			},
			admits: (person: Member, admitted: boolean) =>
				Effect.sync(() => {
					story.tell(`the app ${admitted ? "admits" : "no longer admits"} ${person}`);
					return admitted ? engine.state.admitted.add(person) : engine.state.admitted.delete(person);
				}),
			asksApp: ({ cookie, token }: { readonly cookie?: Member; readonly token?: Member }) =>
				browserIdentity(engine.baseUrl, {
					...(cookie === undefined ? {} : { cookie: engine.team[cookie].cookie }),
					...(token === undefined ? {} : bearer(held(engine.signedIn, token).token)),
				}),
			asksMcp: ({
				cookie,
				page,
				scheme,
				token,
			}: {
				readonly cookie?: Member;
				readonly page?: "elsewhere" | "of the app";
				readonly scheme?: string;
				readonly token?: Device;
			}) =>
				whoami(`${engine.baseUrl}/mcp`, {
					...(cookie === undefined ? {} : { cookie: engine.team[cookie].cookie }),
					...(page === undefined ? {} : { origin: page === "of the app" ? engine.pageOrigin : "https://elsewhere.test" }),
					...(token === undefined ? {} : bearer(held(engine.signedIn, token).token, scheme)),
				}),
			asksWithBadToken: (kind: BadToken) =>
				Effect.gen(function* () {
					const before = warnings(engine.logs).length;
					const answer = yield* whoami(`${engine.baseUrl}/mcp`, bearer(yield* badToken(engine, kind)));
					return { answer, logged: warnings(engine.logs).slice(before) };
				}),
			breaks: (outage: Outage) => {
				story.tell(outage);
				return engine.breaks(outage);
			},
			calls: (device: Device, tool: string, parameters?: Readonly<Record<string, unknown>>) => {
				story.tell(`${device} calls ${tool}`);
				return callTool(held(engine.clients, device), tool, parameters);
			},
			callsTogether: Effect.fnUntraced(function* (tool: string, people: readonly Member[]) {
				story.tell(`${people.join(" and ")} call ${tool} at the same time`);
				const calls = yield* Effect.forEach(people, (person) => Effect.forkScoped(callTool(held(engine.clients, person), tool)));
				yield* Queue.takeN(engine.desk.meeting, people.length);
				yield* Deferred.succeed(engine.desk.meetingEnds, undefined);
				return yield* Effect.forEach(calls, (call) => Fiber.join(call));
			}),
			cancelsReading: Effect.fnUntraced(function* () {
				story.tell("the client cancels the call");
				if (engine.reading.call === undefined) {
					return yield* Effect.die("Nobody is reading the file");
				}
				yield* Fiber.interrupt(engine.reading.call);
				yield* Deferred.await(engine.desk.fileClosed);
			}),
			changesPassword: (person: Member, typed = OLD_PASSWORD) => {
				story.tell(`${person} types ${typed} as the current password to change it, and the app does not ask to sign out the other devices`);
				return changesPassword(engine, person, typed);
			},
			connects: (person: Member, device: Device = person, kind?: ClientKind) => {
				story.tell(`${person} connects ${device === person ? "Claude" : device}`);
				return Effect.andThen(signsIn(engine, person, device, kind), connects(engine, device));
			},
			connectsAgain: Effect.fnUntraced(function* () {
				story.tell("Alice connects Claude again");
				const { clientId } = held(engine.signedIn, "Alice");
				engine.clients.set("Alice's old token", held(engine.clients, "Alice"));
				engine.signedIn.set("Alice", yield* signInClient(engine, "Alice", {}, clientId));
				yield* connects(engine, "Alice");
			}),
			connectsAnAssistant: (person: Member) => {
				story.tell(`${person} connects the assistant of the test kit`);
				return assistantOf(engine, person);
			},
			deploys: () => {
				story.tell("a new version of the app takes over");
				return engine.deploys;
			},
			disconnects: (person: Member, device: Device = person) => {
				story.tell(`${person} disconnects ${device === person ? "Claude" : `the client of ${device}`}`);
				return disconnects(engine, person, held(engine.signedIn, device).clientId);
			},
			disconnectsAssistant: (person: Member, { clientId }: { readonly clientId: string }) => {
				story.tell(`${person} disconnects the assistant`);
				return disconnects(engine, person, clientId);
			},
			documents: (device: Device) => Effect.sync(() => held(engine.signedIn, device).documents),
			errors: () => Effect.sync(() => engine.logs.filter(({ level }) => level === "Error").map(({ message }) => reasonOf(message))),
			file: () => Effect.sync(() => engine.desk.file.state),
			instructions: (device: Device) => Effect.sync(() => held(engine.clients, device).instructions),
			// The story's clock stands still while people connect, so the clients come by device and not by age.
			listsClients: Effect.fnUntraced(function* (person: Member) {
				const rpc = yield* appClient(engine.baseUrl, { cookie: engine.team[person].cookie });
				const devices = new Map([...engine.signedIn].map(([device, { clientId }]) => [clientId, device]));
				const clients = yield* rpc("identity.connectedClients.list", undefined);
				return clients
					.map(({ clientId, name, scopes }) => ({ device: devices.get(clientId), name, scopes: scopes.toSorted() }))
					.toSorted((a, b) => String(a.device).localeCompare(String(b.device)));
			}),
			narrows: (person: Member, scopes: string[]) => {
				story.tell(`${person} leaves Claude only ${scopes.join(" ")}`);
				return Effect.promise(async () => {
					const headers = new Headers({ cookie: engine.team[person].cookie });
					const { clientId } = held(engine.signedIn, person);
					const consent = (await engine.auth.api.getOAuthConsents({ headers })).find((entry) => entry.clientId === clientId);
					await engine.auth.api.updateOAuthConsent({ body: { id: consent?.id ?? "", update: { scopes } }, headers });
				});
			},
			programOf: Effect.fnUntraced(function* (device: Device) {
				const program = yield* callTool(held(engine.clients, device), "whichProgram");
				if (typeof program === "string" || !("name" in program)) {
					return program;
				}
				const signedInClient = [...engine.signedIn].find(([, { clientId }]) => clientId === program.id);
				return { device: signedInClient?.[0], name: program.name };
			}),
			renews: Effect.fnUntraced(function* (person: Member) {
				story.tell(`${person}'s Claude renews its token`);
				const renewed = yield* refreshClient(engine.resource, held(engine.signedIn, person));
				if (typeof renewed === "string") {
					return renewed;
				}
				engine.signedIn.set(person, renewed);
				yield* connects(engine, person);
				return "renewed";
			}),
			resetsPassword: (person: Member) => {
				story.tell(`${person} forgot the password and sets a new one`);
				return Effect.promise(async () => {
					await engine.auth.api.requestPasswordReset({ body: { email: `${person.toLowerCase()}@app.test` } });
					await engine.auth.api.resetPassword({ body: { newPassword: "a-new-password", token: engine.resetTokens.get(person) ?? "" } });
				});
			},
			startsNewSession: (device: Device) => {
				story.tell(`${device} starts a new session with the token it has`);
				return connects(engine, device);
			},
			startsReading: Effect.fnUntraced(function* (person: Member) {
				story.tell(`${person} asks for the file, which takes long`);
				engine.reading.call = yield* Effect.forkScoped(callTool(held(engine.clients, person), "readFile", { slowly: true }));
				yield* Deferred.await(engine.desk.fileOpened);
			}),
			stepsDown: (person: Member) => {
				story.tell(`${person} steps down to user`);
				return Effect.asVoid(assignRole({ roles: Roles }, engine.team[person].id, "user"));
			},
			timePasses: (time: Duration.Input) => TestClock.adjust(time),
			tools: (device: Device) => listTools(held(engine.clients, device)),
		}),
	});
}

export const mcpStory = appStory("public");
export const developmentStory = appStory("behind its dev server");

// An error is logged as what failed, followed by the redacted cause.
function reasonOf(message: unknown): unknown {
	const [, cause]: unknown[] = Array.isArray(message) ? message : [];
	const reason = Predicate.hasProperty(cause, "cause") ? cause.cause : cause;
	return Predicate.hasProperty(reason, "message") ? reason.message : message;
}

function warnings(logs: Engine["logs"]) {
	return logs.filter(({ level }) => level === "Warn" || level === "Error").map(({ message }) => message);
}

export function connected(person: Member, device: Device = person, kind?: ClientKind) {
	return mcpStory.trait("clients", `${person} has connected ${device === person ? "Claude" : device}`, (engine) =>
		Effect.andThen(signsIn(engine, person, device, kind), connects(engine, device)),
	);
}

export function signedIn(person: Member, device: Device = person) {
	return mcpStory.trait("clients", `${person} has signed ${device === person ? "Claude" : device} in, and it has asked nothing yet`, (engine) =>
		signsIn(engine, person, device),
	);
}
