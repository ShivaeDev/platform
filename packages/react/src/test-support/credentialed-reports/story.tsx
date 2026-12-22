import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { sendErrorReport } from "@shivaedev/contract/adapters/sendErrorReport.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { type FakeHttpReply, fakeHttpService } from "@shivaedev/test-story/server/fakeHttpService.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { nameForStory } from "#test/nameForStory.ts";
import { Notes } from "#test/native-page/Notes.tsx";
import { type PageAnswer, visit } from "#test/native-page/visit.ts";
import { Screen } from "#test/Screen.ts";

const PAGE = "https://localhost";
const CREDENTIAL = "alice-signed-credential";
const ERRORS_PATH = "/_platform/errors";
const LOOKUP_LIMIT = "3 seconds";
const ENOUGH_TO_SHOW_A_LOOP = 5;

interface State {
	readonly answers: Promise<PageAnswer>[];
	readonly lookups: { count: number };
	readonly registry: AtomRegistry.AtomRegistry;
	readonly screen: Screen;
	servers?: { readonly elsewhere: Service; readonly host: Service };
}

type Service = Effect.Success<ReturnType<typeof receiver>>;

function receiver({ headers, status }: FakeHttpReply) {
	const cors = {
		"access-control-allow-credentials": "true",
		"access-control-allow-headers": "authorization, content-type",
		"access-control-allow-origin": PAGE,
	};
	return fakeHttpService({
		routes: {
			preflight: { method: "OPTIONS", path: ERRORS_PATH, reply: () => ({ headers: cors, status: 204 }) },
			report: { method: "POST", path: ERRORS_PATH, reply: () => ({ headers: { ...cors, ...headers }, status: status ?? 202 }) },
		},
	});
}

function reports({ requests }: Service) {
	return requests.filter(({ method }) => method === "POST");
}

function servers({ servers: open }: State) {
	if (open === undefined) {
		throw new Error("No page is open; give the story an opened trait");
	}
	return open;
}

export const credentialedReports = storyKit({
	clock: "test",
	*create() {
		const registry = yield* Effect.acquireRelease(
			Effect.sync(() => AtomRegistry.make()),
			(current) => Effect.sync(() => current.dispose()),
		);
		const state: State = { answers: [], lookups: { count: 0 }, registry, screen: new Screen(() => undefined) };
		return state;
	},
	name: "a page that presents a stored credential to a plain server",
	stages: ["screen"],
	verbs: (state, story) => {
		state.screen.tell = story.tell;
		const answers = Effect.suspend(() => Effect.promise(() => Promise.all(state.answers)));
		return {
			aMinutePasses: () => {
				story.tell("a minute passes");
				return passes("1 minute", answers);
			},
			answers: () => answers,
			credentialLookups: () => Effect.sync(() => state.lookups.count),
			fails: (message: string) =>
				state.screen.act(`the page fails with ${message}`, () =>
					window.dispatchEvent(new ErrorEvent("error", { error: new Error(message), message })),
				),
			givesUpOnCredential: () => {
				story.tell(`${LOOKUP_LIMIT} pass`);
				return passes(LOOKUP_LIMIT, answers);
			},
			received: () =>
				Effect.sync(() =>
					reports(servers(state).host).map(({ body, headers: { authorization, cookie } }) => {
						const { message }: { readonly message: string } = JSON.parse(body.toString());
						return { authorization, cookie, message };
					}),
				),
			receivedElsewhere: () => Effect.sync(() => reports(servers(state).elsewhere).length),
			reports: (message: string) => {
				story.tell(`the page reports ${message}`);
				return sendErrorReport({ kind: "error", message });
			},
			waitsForCredential: (message: string) =>
				Effect.gen(function* () {
					story.tell(`the page reports ${message} and waits for its stored credential`);
					yield* Effect.forkScoped(sendErrorReport({ kind: "error", message }));
					yield* untilTimer(LOOKUP_LIMIT);
				}),
		};
	},
});

const LOOKUPS = {
	"answers alice's": () => Effect.succeed(CREDENTIAL),
	"never answers": () => Effect.never,
	"raises an error of its own": (lookups: State["lookups"]) =>
		Effect.sync(() => {
			if (lookups.count < ENOUGH_TO_SHOW_A_LOOP) {
				queueMicrotask(() => window.dispatchEvent(new ErrorEvent("error", { error: new Error("The keychain is locked") })));
			}
			return CREDENTIAL;
		}),
	"raises an error of its own 2 seconds later": (lookups: State["lookups"]) =>
		Effect.gen(function* () {
			if (lookups.count < ENOUGH_TO_SHOW_A_LOOP) {
				yield* Effect.forkDetach(sendErrorReport({ kind: "error", message: "The keychain is locked" }).pipe(Effect.delay("2 seconds")));
			}
			return CREDENTIAL;
		}),
	"throws": () => Effect.die(new Error("The keychain is locked")),
};

export function pageOpened(lookup: keyof typeof LOOKUPS, host: "records reports" | "redirects reports elsewhere" = "records reports") {
	return credentialedReports.trait(
		"screen",
		`a page from an app bundle names a server that ${host} and that it holds a session cookie for, and its credential lookup ${lookup}`,
		function* (state) {
			const elsewhere = yield* receiver({ status: 202 });
			const opened = yield* receiver(
				host === "records reports" ? { status: 202 } : { headers: { location: `${elsewhere.url}${ERRORS_PATH}` }, status: 307 },
			);
			state.servers = { elsewhere, host: opened };
			yield* visit([], `${opened.url}/notes`);
			yield* seedCookies([{ name: "session", path: "/", value: "alice-browser-session" }]);
			yield* visit(state.answers, `${PAGE}/`);
			const bearerToken = Effect.suspend(() => {
				state.lookups.count += 1;
				return LOOKUPS[lookup](state.lookups);
			});
			yield* nameForStory({ bearerToken, origin: opened.url });
			yield* state.screen.open(<Notes registry={state.registry} />);
		},
	);
}
