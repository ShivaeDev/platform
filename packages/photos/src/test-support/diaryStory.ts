import { Context, DateTime, Effect, Schema } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Diary } from "#generated/test-support/Diary.ts";
import { PhotoId } from "#PhotoId.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { RemoveUnusedPhotos } from "#server/photos.ts";
import { installCanvas, installConnection, pickPhotos } from "#test/adapters/phone.ts";
import { Access, type Person, TEAM } from "#test/appAuth.ts";
import { openPage, type Page } from "#test/openPage.tsx";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { startHost } from "#test/startHost.ts";

const decodeAdded = Schema.decodeUnknownEffect(Schema.Struct({ id: PhotoId }));

const diaryEngine = Effect.fnUntraced(function* () {
	const host = yield* startHost();
	const people = yield* Effect.all({
		ada: host.signedIn("ada", { role: TEAM.ada }),
		bob: host.signedIn("bob", { role: TEAM.bob }),
		carol: host.signedIn("carol", { role: TEAM.carol }),
	});
	const guest = yield* host.visitor();
	yield* Effect.acquireRelease(Effect.sync(installCanvas), (restore) => Effect.sync(restore));
	const fetch = domFetch(host.baseUrl);
	const { connection } = yield* Effect.acquireRelease(
		Effect.sync(() => installConnection(fetch)),
		({ restore }) => Effect.sync(restore),
	);
	const screen: { page?: Page } = {};
	return { connection, guest, host, people, screen, transport: fetch.pending };
});
type Engine = Effect.Success<ReturnType<typeof diaryEngine>>;

function pageOf({ screen: { page } }: Engine) {
	if (page === undefined) {
		throw new Error("No page is open");
	}
	return page;
}

const adds = Effect.fnUntraced(function* ({ people }: Engine, person: Person, photo: Uint8Array<ArrayBuffer>) {
	const answer = yield* people[person].request(PHOTOS_PATH, { body: photo, method: "POST" });
	const body = yield* Effect.promise(() => answer.json());
	return answer.status === 201 ? (yield* decodeAdded(body)).id : `refused with ${answer.status}`;
});

const addsPhotos = Effect.fnUntraced(function* (engine: Engine, person: Person, photo: Uint8Array<ArrayBuffer>, count: number) {
	const added = yield* Effect.replicateEffect(adds(engine, person, photo), count, { concurrency: 10 });
	return added.filter((answer) => !answer.startsWith("refused")).length;
});

const guestAdds = Effect.fnUntraced(function* ({ guest }: Engine, photo: Uint8Array<ArrayBuffer>) {
	yield* guest.request("/api/auth/sign-in/anonymous", { method: "POST" });
	return (yield* guest.request(PHOTOS_PATH, { body: photo, method: "POST" })).status;
});

const sees = Effect.fnUntraced(function* ({ host, people }: Engine, person: Person | "a stranger", id: string) {
	const { request } = person === "a stranger" ? yield* host.visitor() : people[person];
	const answer = yield* request(`${PHOTOS_PATH}/${id}`);
	return answer.ok ? new Uint8Array(yield* Effect.promise(() => answer.arrayBuffer())) : `refused with ${answer.status}`;
}, Effect.scoped);

interface Entry {
	readonly photos: readonly string[];
	readonly shownTo?: Person;
}

const writes = Effect.fnUntraced(function* ({ people }: Engine, person: Person, title: string, { photos, shownTo }: Entry) {
	const rpc = yield* people[person].rpc(Diary);
	return yield* answered(
		rpc["diary.write"]({ photoIds: photos, shownTo: shownTo === undefined ? null : people[shownTo].user.id, title }).pipe(Effect.as("saved")),
	);
}, Effect.scoped);

const tears = Effect.fnUntraced(function* ({ people }: Engine, person: Person, title: string) {
	const rpc = yield* people[person].rpc(Diary);
	yield* rpc["diary.tear"]({ title });
}, Effect.scoped);

const copyOf = Effect.fnUntraced(function* ({ people }: Engine, person: Person) {
	const rpc = yield* people[person].rpc(Account);
	const link = yield* rpc["identity.account.copyLink"]();
	const answer = yield* people[person].request(link);
	return yield* Effect.promise(() => answer.text());
}, Effect.scoped);

const deletesAccount = Effect.fnUntraced(function* ({ people }: Engine, person: Person) {
	const rpc = yield* people.carol.rpc(UsersPage.contract);
	yield* rpc["admin.users.delete"]({ userId: people[person].user.id });
}, Effect.scoped);

const opens = Effect.fnUntraced(function* (engine: Engine, person: Person, tell: (line: string) => void) {
	const { cookies, protocol, user } = engine.people[person];
	yield* seedCookies((yield* cookies()).map(({ name, value }) => ({ name, value })));
	engine.screen.page = yield* openPage({
		protocol,
		session: { session: { id: person }, user: { id: user.id, permissions: Access.grants(TEAM[person]) } },
		tell,
		transport: engine.transport,
	});
});

const chooses = Effect.fnUntraced(function* (engine: Engine, count: number) {
	const input = document.querySelector<HTMLInputElement>("input[type=file]");
	if (input === null) {
		return yield* Effect.die("The page asks for no photo");
	}
	yield* Effect.promise(() => reactAct(() => Promise.resolve(pickPhotos(input, count))));
	yield* pageOf(engine).settle();
});

const storedPhotos = Effect.fnUntraced(function* ({ host }: Engine) {
	const sql = Context.get(host.context, SqlClient.SqlClient);
	return (yield* sql`select id from photos`).length;
});

const entries = Effect.fnUntraced(function* (engine: Engine) {
	yield* pageOf(engine).sync();
	const list = document.querySelector("[aria-label=Entries]");
	return { pictures: list?.querySelectorAll("img").length, words: list?.textContent };
});

export const diaryStory = storyKit({
	around: (effect) => withIsolatedDatabase(withControlledDate(effect)),
	clock: DateTime.makeUnsafe("2026-10-14T12:00:00Z"),
	create: diaryEngine,
	inspect: () => ({ page: document.body.textContent }),
	layer: postgresLayer,
	name: "a diary with photos",
	runIf: testDatabase,
	stages: ["host"],
	verbs: (engine, story) => ({
		adds: (person: Person, photo: Uint8Array<ArrayBuffer>) => {
			story.tell(`${person} adds a photo`);
			return adds(engine, person, photo);
		},
		addsPhotos: (person: Person, photo: Uint8Array<ArrayBuffer>, count: number) => {
			story.tell(`${person} adds ${count} photos`);
			return addsPhotos(engine, person, photo, count);
		},
		chooses: (count: number) => chooses(engine, count),
		connectionReturns: () =>
			Effect.sync(() => {
				engine.connection.lostAfter = Number.POSITIVE_INFINITY;
			}),
		copyOf: (person: Person) => copyOf(engine, person),
		dayPasses: () => Effect.andThen(TestClock.adjust("25 hours"), sweep(engine)),
		deletesAccount: (person: Person) => {
			story.tell(`carol deletes the account of ${person}`);
			return deletesAccount(engine, person);
		},
		entries: () => entries(engine),
		guestAdds: (photo: Uint8Array<ArrayBuffer>) => {
			story.tell("a visitor tries the app as a guest and adds a photo");
			return guestAdds(engine, photo);
		},
		hourPasses: () => Effect.andThen(TestClock.adjust("1 hour"), sweep(engine)),
		loads: () => engine.connection.askedFor,
		losesConnectionAfter: (photos: number) =>
			Effect.sync(() => {
				engine.connection.lostAfter = photos;
			}),
		opens: (person: Person) => opens(engine, person, story.tell),
		presses: (button: string) => Effect.andThen(pageOf(engine).click({ name: button, role: "button" }), pageOf(engine).settle()),
		problem: () => pageOf(engine).text("[role=alert]"),
		sees: (person: Person | "a stranger", id: string) => sees(engine, person, id),
		storedPhotos: () => storedPhotos(engine),
		tears: (person: Person, title: string) => tears(engine, person, title),
		titles: (title: string) => pageOf(engine).enter({ label: "Title" }, title),
		writes: (person: Person, title: string, entry: Entry) => {
			story.tell(`${person} writes ${title}`);
			return writes(engine, person, title, entry);
		},
	}),
});

function sweep({ host }: Engine) {
	return Effect.andThen(host.jobs.trigger(RemoveUnusedPhotos), host.jobs.runUntilIdle());
}
