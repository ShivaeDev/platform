import { Context, Effect } from "effect";
import { SqlClient } from "effect/sql";
import { TestClock } from "effect/testing";
import { UsersPage } from "@shivaedev/admin/users/Page.ts";
import { browserDraftFiles } from "@shivaedev/client/adapters/browserDraftFiles.ts";
import { draftOperation } from "@shivaedev/client/adapters/draftSession.ts";
import { Account } from "@shivaedev/identity/generated/Account.ts";
import { appTestDatabase } from "@shivaedev/test-kits/host/appTestDatabase.ts";
import { photoPicker } from "@shivaedev/test-kits/photos/picker.ts";
import { samplePhoto } from "@shivaedev/test-kits/photos/sample.ts";
import { sentPhoto } from "@shivaedev/test-kits/photos/sent.ts";
import { focusNow } from "@shivaedev/test-kits/ui/adapters/focusNow.ts";
import { seedCookies } from "@shivaedev/test-story/server/adapters/seedCookies.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { domFetch } from "@shivaedev/test-story/server/domFetch.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Diary } from "#generated/test-support/Diary.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { RemoveUnusedPhotos } from "#server/photos.ts";
import { deviceFiles } from "#test/adapters/deviceFiles.ts";
import { holdsShrinking } from "#test/adapters/holdsShrinking.ts";
import { installConnection } from "#test/adapters/installConnection.ts";
import { untilShown } from "#test/adapters/untilShown.ts";
import { Access, type Person, TEAM } from "#test/appAuth.ts";
import { type Browser, openPage, type Page } from "#test/openPage.tsx";
import { app, startHost } from "#test/startHost.ts";
import { pageByEffect } from "#test/ui/pageByEffect.ts";
import { failsOnce, sentByUses } from "#test/ui/standIn.ts";

type Library = "Effect UI" | "react";
type OpensPage = (browser: Browser, path?: string) => ReturnType<typeof openPage>;

const diaryEngine = Effect.fnUntraced(function* (visitors: boolean, opensPage: OpensPage) {
	const host = yield* startHost(visitors);
	const people = yield* Effect.all({
		ada: host.signedIn("ada", { role: TEAM.ada }),
		bob: host.signedIn("bob", { role: TEAM.bob }),
		carol: host.signedIn("carol", { role: TEAM.carol }),
	});
	const guest = yield* host.visitor();
	const picker = yield* photoPicker;
	sentByUses();
	const fetch = yield* domFetch(host.baseUrl);
	const { connection } = yield* Effect.acquireRelease(Effect.sync(installConnection), ({ restore }) => Effect.sync(restore));
	const files = yield* deviceFiles;
	const screen: { page?: Page } = {};
	return { connection, files, guest, host, opensPage, people, picker, screen, transport: fetch.pending };
});
type Engine = Effect.Success<ReturnType<typeof diaryEngine>> & { readonly library: Library };

interface Choosing {
	readonly button?: string;
	readonly group?: string;
}

function pageOf({ screen: { page } }: Engine) {
	if (page === undefined) {
		throw new Error("No page is open");
	}
	return page;
}

function adds({ people }: Engine, person: Person, photo: Uint8Array<ArrayBuffer>) {
	return sentPhoto(people[person], photo).pipe(Effect.catchTag("PhotoNotStored", ({ status }) => Effect.succeed(`refused with ${status}`)));
}

const addsPhotos = Effect.fnUntraced(function* (engine: Engine, person: Person, photo: Uint8Array<ArrayBuffer>, count: number) {
	const added = yield* Effect.replicateEffect(adds(engine, person, photo), count, { concurrency: 10 });
	return added.filter((answer) => !answer.startsWith("refused")).length;
});

const guestAdds = Effect.fnUntraced(function* ({ guest }: Engine, photo: Uint8Array<ArrayBuffer>) {
	yield* guest.request("/api/auth/sign-in/anonymous", { method: "POST" });
	return (yield* guest.request(`${PHOTOS_PATH}/${crypto.randomUUID()}`, { body: photo, method: "PUT" })).status;
});

const sees = Effect.fnUntraced(function* ({ host, people }: Engine, person: Person | "a stranger", id: string) {
	const { request } = person === "a stranger" ? yield* host.visitor() : people[person];
	const answer = yield* request(`${PHOTOS_PATH}/${id}`);
	return answer.ok ? new Uint8Array(yield* Effect.promise(() => answer.arrayBuffer())) : `refused with ${answer.status}`;
}, Effect.scoped);

// A chat reads the page behind the link, then opens the picture that it names.
const chatShows = Effect.fnUntraced(function* (engine: Engine, title: string) {
	const { request } = yield* engine.host.visitor();
	const page = yield* Effect.flatMap(request(`/entries/${title}`), (answer) => Effect.promise(() => answer.text()));
	const id = page.match(/(?<id>[^"/]+)" property="og:image"/u)?.groups?.id;
	return id === undefined ? "no picture" : yield* sees(engine, "a stranger", id);
}, Effect.scoped);

interface Entry {
	readonly photos: readonly string[];
	readonly shownTo?: Person | "everybody";
}

const writes = Effect.fnUntraced(function* ({ people }: Engine, person: Person, title: string, { photos, shownTo }: Entry) {
	const rpc = yield* people[person].rpc(Diary);
	return yield* answered(
		rpc["diary.write"]({
			photoIds: photos,
			published: shownTo === "everybody",
			shownTo: shownTo === undefined || shownTo === "everybody" ? null : people[shownTo].user.id,
			title,
		}).pipe(Effect.as("saved")),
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

const opens = Effect.fnUntraced(function* (engine: Engine, person: Person, tell: (line: string) => void, path?: string) {
	const { cookies, protocol, user } = engine.people[person];
	yield* seedCookies((yield* cookies()).map(({ name, value }) => ({ name, value })));
	yield* engine.screen.page?.closes ?? Effect.void;
	engine.screen.page = yield* engine.opensPage(
		{
			files: engine.files,
			protocol,
			session: { session: { id: person }, user: { id: user.id, permissions: Access.grants(TEAM[person]) } },
			tell,
			transport: engine.transport,
		},
		path,
	);
});

const chooses = Effect.fnUntraced(function* (engine: Engine, count: number, { button = "Add photos", group }: Choosing = {}) {
	const photos = Array.from({ length: count }, () => samplePhoto);
	if (engine.library === "react") {
		return yield* engine.picker.chooses(photos, button);
	}
	yield* engine.picker.gives(photos);
	const page = group === undefined ? pageOf(engine) : pageOf(engine).within({ name: group, role: "group" });
	yield* page.click({ name: button, role: "button" });
});

// Nothing settles while the photo is held back, so the story waits for what the page shows.
const savesWhilePhotoIsOnItsWay = Effect.fnUntraced(function* (engine: Engine) {
	const arrives = yield* engine.connection.holds();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	yield* pageOf(engine).click({ name: "Save", role: "button" });
	const words = pageOf(engine).text("form button[type=submit]");
	yield* arrives;
	yield* pageOf(engine).settle();
	return words;
});

const leavesAndReturnsWhileItIsMadeSmall = Effect.fnUntraced(function* (engine: Engine) {
	const goesOn = yield* holdsShrinking();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	const link = Object.assign(document.createElement("a"), { href: "/uses", textContent: "Elsewhere" });
	document.querySelector("main")?.append(link);
	yield* pageOf(engine).click({ name: "Elsewhere", role: "link" });
	yield* untilShown("[aria-label=Composer]");
	window.history.back();
	yield* untilShown("[aria-label=Entries]");
	yield* goesOn;
	yield* pageOf(engine).settle();
});

const removesWhileItIsMadeSmall = Effect.fnUntraced(function* (engine: Engine) {
	const goesOn = yield* holdsShrinking();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	yield* pageOf(engine).click({ name: "Remove photo 1", role: "button" });
	yield* goesOn;
	yield* pageOf(engine).settle();
});

function titleField({ library }: Engine) {
	return library === "react" ? "Title" : "Title (optional)";
}

function draft(engine: Engine) {
	const page = pageOf(engine);
	return { photos: document.querySelectorAll("[aria-label=Chosen] img").length, title: page.value({ label: titleField(engine) }) };
}

const storedPhotos = Effect.fnUntraced(function* ({ host }: Engine) {
	const sql = Context.get(host.context, SqlClient.SqlClient);
	return (yield* sql`select id from photos`).length;
});

const entries = Effect.fnUntraced(function* (engine: Engine) {
	yield* pageOf(engine).sync();
	const list = document.querySelector("[aria-label=Entries]");
	return { pictures: list?.querySelectorAll("img").length, words: list?.textContent };
});

function diary(name: string, visitors: boolean, library: Library = "react") {
	return storyKit({
		...appTestDatabase(app),
		create: () => Effect.map(diaryEngine(visitors, library === "react" ? openPage : pageByEffect), (engine) => ({ ...engine, library })),
		inspect: () => ({ page: document.body.textContent }),
		name,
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
			chatShows: (title: string) => chatShows(engine, title),
			chooses: (count: number, where?: Choosing) => Effect.andThen(chooses(engine, count, where), pageOf(engine).settle()),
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
			dialogCloses: () => Effect.as(pageOf(engine).gone("[role=dialog]"), true),
			draft: () => draft(engine),
			eightDaysPass: () => Effect.andThen(TestClock.adjust("193 hours"), sweep(engine)),
			entries: () => entries(engine),
			failsOnce: (command: string) => Effect.sync(() => failsOnce(command)),
			focused: () => focusNow,
			guestAdds: (photo: Uint8Array<ArrayBuffer>) => {
				story.tell("a visitor tries the app as a guest and adds a photo");
				return guestAdds(engine, photo);
			},
			hourPasses: () => Effect.andThen(TestClock.adjust("1 hour"), sweep(engine)),
			isOff: (button: string) => document.querySelector(`[aria-label="${button}"]`)?.getAttribute("aria-disabled") === "true",
			leavesAndReturnsWhileItIsMadeSmall: () => leavesAndReturnsWhileItIsMadeSmall(engine),
			loads: () => engine.connection.askedFor,
			losesConnectionAfter: (photos: number) =>
				Effect.sync(() => {
					engine.connection.lostAfter = photos;
				}),
			opens: (person: Person, path?: string) => {
				story.tell(`${person} opens the diary on this browser, in place of the page that was open`);
				return opens(engine, person, story.tell, path);
			},
			photosOnDevice: () =>
				Effect.map(
					draftOperation(() => browserDraftFiles.keys("")),
					(keys) => keys.length,
				),
			pictures: () =>
				[...document.querySelectorAll("img")].map(({ alt }) => alt).filter((alt) => alt.startsWith("Front") || alt.startsWith("Nutrition")),
			presses: (button: string) => Effect.andThen(pageOf(engine).click({ name: button, role: "button" }), pageOf(engine).settle()),
			problem: () => pageOf(engine).text(library === "react" ? "[role=alert]" : ".kit-tiles .kit-error"),
			removesWhileItIsMadeSmall: () => removesWhileItIsMadeSmall(engine),
			savesWhilePhotoIsOnItsWay: () => savesWhilePhotoIsOnItsWay(engine),
			sees: (person: Person | "a stranger", id: string) => sees(engine, person, id),
			sent: () => sentByUses(),
			startsToSave: () => pageOf(engine).click({ name: "Save", role: "button" }),
			storedPhotos: () => storedPhotos(engine),
			tears: (person: Person, title: string) => tears(engine, person, title),
			timesTold: (words: string) => (document.body.textContent ?? "").split(words).length - 1,
			titles: (title: string) => pageOf(engine).enter({ label: titleField(engine) }, title),
			told: (group: string) => pageOf(engine).within({ name: group, role: "group" }).text("[role=status]"),
			writes: (person: Person, title: string, entry: Entry) => {
				story.tell(`${person} writes ${title}`);
				return writes(engine, person, title, entry);
			},
		}),
	});
}

export const diaryStory = diary("a diary with photos", true);
export const diaryOnEffectUi = diary("a diary with photos on Effect UI", true, "Effect UI");
export const membersDiary = diary("a diary for members", false);

function sweep({ host }: Engine) {
	return Effect.andThen(host.jobs.trigger(RemoveUnusedPhotos), host.jobs.runUntilIdle());
}
