import { Effect, Schema } from "effect";
import { type RpcClient, RpcGroup } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { SqlClient } from "effect/sql";
import type { DeclaredOptions } from "@shivaedev/identity/server/better-auth/define.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { SessionsPage } from "#sessions/Page.ts";
import { Access } from "#test/Access.ts";
import { type AppAuth, startHost } from "#test/AdminHost.ts";
import { answered } from "#test/answers.ts";
import { appAuth, renamedAuth } from "#test/appAuth.ts";
import { browserZone } from "#test/browserZone.ts";
import { type OpenPage, openAdminPage } from "#test/openAdminPage.ts";
import { alertOn, controlsOn, focusedOn, questionOn, rowOf, shownNames, shownPerson, shownRoles, shownSession } from "#test/peopleReadouts.ts";
import { postgresLayer, testDatabase } from "#test/postgresLayer.ts";
import { posts } from "#test/posts.ts";
import { rememberedSession } from "#test/rememberedSession.ts";
import { type Member, TEAM } from "#test/team.ts";
import { UsersPage } from "#users/Page.ts";

type Role = typeof Access.Role.Type;

const pages = RpcGroup.make().merge(UsersPage.contract, SessionsPage.contract);
type Pages = RpcClient.FromGroup<typeof pages, RpcClientError>;
const Account = Schema.Struct({ role: Access.Role });
const NoteOwner = Schema.Struct({ userId: Schema.String });

const peopleEngine = Effect.fnUntraced(function* <TOptions extends DeclaredOptions>(
	auth: AppAuth<TOptions>,
	roleNames: Readonly<Partial<Record<Role, string>>>,
) {
	const host = yield* startHost(auth);
	const sql = yield* SqlClient.SqlClient;
	yield* browserZone("Europe/Berlin");
	const browsers = new Map<string, Effect.Success<ReturnType<typeof host.visit>>>();
	// Someone outside the team keeps one browser, whose cookies follow what they do; a team member arrives signed in.
	const browserOf = Effect.fnUntraced(function* (name: string) {
		const browser = browsers.get(name) ?? (isMember(name) ? yield* host.visit(name) : yield* httpVisitor(host.url));
		browsers.set(name, browser);
		return browser;
	});
	return { ...host, browserOf, open: new Map<Member, OpenPage>(), roleNames, sql };
});
type Engine = Effect.Success<ReturnType<typeof peopleEngine>>;

function isMember(name: string): name is Member {
	return Object.hasOwn(TEAM, name);
}

function pageOf(engine: Engine, person: Member) {
	const page = engine.open.get(person);
	if (page === undefined) {
		throw new Error(`${person} has no page open`);
	}
	return page;
}

const goesToPeople = Effect.fnUntraced(function* ({ address, container, driver }: OpenPage) {
	const menu = container.querySelector("nav");
	// On Effect UI an open question covers the menu.
	if (container.querySelector(".kit-question [role=alertdialog]:not([data-closed])") !== null) {
		yield* driver.click({ name: "Cancel", role: "button" });
		yield* driver.settle();
	}
	if (menu !== null && address().startsWith(`${UsersPage.path}/`)) {
		yield* driver.within(menu).click({ name: "People", role: "link" });
		yield* driver.settle();
	}
});

const opensPerson = Effect.fnUntraced(function* (page: OpenPage, name: string) {
	if (page.address() !== `${UsersPage.path}/${name.toLowerCase()}`) {
		yield* goesToPeople(page);
		yield* page.driver.within(rowOf(page, name)).click({ name, role: "link" });
		yield* page.driver.settle();
	}
});

const asks = Effect.fnUntraced(function* <A, E, R>(engine: Engine, person: Member, ask: (rpc: Pages) => Effect.Effect<A, E, R>) {
	return yield* answered(ask(yield* (yield* engine.visit(person)).rpc(pages)));
}, Effect.scoped);

const opensPage = Effect.fnUntraced(function* (engine: Engine, person: Member, page: "sessions" | "users", tell: (line: string) => void) {
	const browser = yield* engine.visit(person);
	const { session, user } = engine.team[person];
	const { role } = yield* Effect.promise(() => engine.accounts.findUserById(user.id)).pipe(
		Effect.flatMap(Schema.decodeUnknownEffect(Account)),
		Effect.orDie,
	);
	engine.open.set(
		person,
		yield* openAdminPage(
			{
				protocol: browser.protocol,
				roleNames: engine.roleNames,
				session: rememberedSession(person, session.id, role),
				signOut: browser.request("/api/auth/sign-out", { method: "POST" }).pipe(Effect.orDie, Effect.asVoid),
				tell: (line) => tell(`${person}: ${line}`),
			},
			`/admin/${page}`,
		),
	);
});

function credentials(name: string) {
	return { email: `${name.toLowerCase()}@app.test`, password: `${name}-sign-in-password` };
}

function loggedAs({ logs }: Engine, message: string) {
	return logs.filter((log) => log.message === message).map(({ annotations }) => annotations);
}

function peopleKit<TOptions extends DeclaredOptions>(auth: AppAuth<TOptions>, roleNames: Readonly<Partial<Record<Role, string>>>) {
	return storyKit({
		around: withIsolatedDatabase,
		create: () => peopleEngine(auth, roleNames),
		inspect: ({ open }) => Object.fromEntries([...open].map(([person, { container }]) => [person, container.textContent])),
		layer: postgresLayer,
		name: "an app's users and sessions pages",
		runIf: testDatabase,
		stages: ["people", "page"],
		verbs: (engine, story) => {
			function clicks(person: Member, name: string, inside?: string) {
				const page = pageOf(engine, person);
				const driver = inside === undefined ? page.driver : page.driver.within(rowOf(page, inside));
				return Effect.andThen(driver.click({ name, role: "button" }), page.driver.settle());
			}
			function readsList<A>(readout: (page: OpenPage) => A) {
				return (person: Member) => {
					const page = pageOf(engine, person);
					return Effect.map(goesToPeople(page), () => readout(page));
				};
			}
			function reads<A>(readout: (page: OpenPage) => A) {
				return (person: Member) => Effect.sync(() => readout(pageOf(engine, person)));
			}
			return {
				alert: reads(alertOn),
				asksToDelete: (person: Member, name: string) =>
					Effect.andThen(opensPerson(pageOf(engine, person), name), clicks(person, `Delete ${name.toLowerCase()}@app.test`)),
				asksToEnd: (person: Member, name: string) => clicks(person, `Revoke session for ${name.toLowerCase()}@app.test`, name),
				cancels: (person: Member) => clicks(person, "Cancel"),
				changesRoleDirectly: (person: Member, name: string, role: string) => {
					story.tell(`${person} sends the request that makes ${name} ${role}`);
					return asks(engine, person, (rpc) => rpc["admin.users.changeRole"]({ role, userId: name.toLowerCase() }).pipe(Effect.as("changed")));
				},
				clearedDesks: () => Effect.sync(() => engine.departures.clearedDesks),
				clicks: (person: Member, name: string) => clicks(person, name),
				confirms: (person: Member, what: "delete" | "revoke") => clicks(person, `Confirm ${what}`),
				controlsFor: (person: Member, name: string) => {
					const page = pageOf(engine, person);
					return Effect.map(opensPerson(page, name), () => controlsOn(page));
				},
				databaseMakes: (person: Member, role: Role) => {
					story.tell(`${person} becomes ${role} in the database, which announces nothing`);
					return Effect.promise(() => engine.accounts.updateUser(person.toLowerCase(), { role }));
				},
				databaseRemoves: (person: Member) => {
					story.tell(`${person} is removed in the database, which announces nothing`);
					return Effect.promise(() => engine.accounts.deleteUser(person.toLowerCase()));
				},
				deletesDirectly: (person: Member, name: string) => {
					story.tell(`${person} sends the request that deletes ${name}`);
					return asks(engine, person, (rpc) => rpc["admin.users.delete"]({ userId: name.toLowerCase() }).pipe(Effect.as("deleted")));
				},
				focused: reads(focusedOn),
				heading: reads(({ container }) => container.querySelector("h1")?.textContent ?? "an admin page"),
				logged: (message: "User deleted" | "User role changed") =>
					Effect.sync(() => loggedAs(engine, message).map(({ actorId, role, targetId }) => ({ actor: actorId, person: targetId, role }))),
				names: readsList(shownNames),
				noteOwners: () =>
					readSql(NoteOwner)`select user_id as "userId" from notes order by user_id`.pipe(
						Effect.provideService(SqlClient.SqlClient, engine.sql),
						Effect.map((rows) => rows.map(({ userId }) => userId)),
					),
				opens: (person: Member, page: "sessions" | "users") => {
					story.tell(`${person} opens the ${page} page`);
					return opensPage(engine, person, page, story.tell);
				},
				opensPerson: (person: Member, name: string) => opensPerson(pageOf(engine, person), name),
				picksRole: (person: Member, name: string, words: string) => {
					const page = pageOf(engine, person);
					return opensPerson(page, name).pipe(Effect.andThen(page.driver.select("select", words)), Effect.andThen(page.driver.settle()));
				},
				pressesEscape: (person: Member) => {
					const { driver } = pageOf(engine, person);
					return Effect.andThen(driver.pressKey({ name: "Cancel", role: "button" }, "Escape"), driver.settle());
				},
				question: reads(questionOn),
				readsUsers: (person: Member) => {
					story.tell(`${person} reads the users`);
					return asks(engine, person, (rpc) => Effect.map(rpc["admin.users.list"]({ limit: 20 }), ({ users }) => users.map(({ name }) => name)));
				},
				roles: readsList(shownRoles),
				seesPerson: (person: Member, name: string) => Effect.sync(() => shownPerson(pageOf(engine, person), name)),
				seesSession: (person: Member, name: string) => Effect.sync(() => shownSession(pageOf(engine, person), name)),
				signsIn: Effect.fnUntraced(function* (name: string) {
					story.tell(`${name} signs in`);
					yield* posts(yield* engine.browserOf(name), "sign-in/email", credentials(name));
				}),
				signsOut: Effect.fnUntraced(function* (name: string) {
					story.tell(`${name} signs out`);
					yield* posts(yield* engine.browserOf(name), "sign-out", {});
				}),
				signsUp: Effect.fnUntraced(function* (name: string) {
					story.tell(`${name} signs up`);
					yield* posts(yield* engine.browserOf(name), "sign-up/email", { ...credentials(name), name });
				}),
				text: reads(({ container }) => container.textContent),
				twoFactorOwners: () =>
					Effect.map(
						Effect.promise(() => engine.adapter.findMany<{ readonly userId: string }>({ model: "twoFactor" })),
						(rows) => rows.map(({ userId }) => userId).toSorted(),
					),
				untilUpToDate: (person: Member) => pageOf(engine, person).driver.sync(),
			};
		},
	});
}

export const peopleStory = peopleKit(appAuth, {});
export const renamedStory = peopleKit(renamedAuth, { auditor: "Read-only reviewer", owner: "Account owner" });

export function pageOpen(person: Member, page: "sessions" | "users") {
	return peopleStory.trait("page", `${person} has the ${page} page open`, (engine) => opensPage(engine, person, page, () => undefined));
}

export function hasRole(person: Member, role: Role) {
	return peopleStory.trait("people", `${person} is ${role}`, ({ accounts, team }) =>
		Effect.promise(() => accounts.updateUser(team[person].user.id, { role })),
	);
}

export const everyoneKeepsNotes = peopleStory.trait("people", "everyone in the team keeps a note", ({ sql, team }) =>
	Effect.forEach(Object.values(team), ({ user }) => sql`insert into notes (title, user_id) values ('a note', ${user.id})`, { discard: true }),
);

export function officeHandsOver(desk: "clears the desk" | "finds the desk locked") {
	return peopleStory.trait("people", `for a person who leaves, one module gives the notes to Ada and another ${desk}`, ({ departures }) =>
		Effect.sync(() => Object.assign(departures, { deskLocked: desk === "finds the desk locked", notesGoTo: "ada" })),
	);
}

export function usesTwoFactor(...people: readonly Member[]) {
	return peopleStory.trait(
		"people",
		`${people.join(" and ")} sign in with two factors, which the app adds only where it mounts`,
		({ adapter, team }) =>
			Effect.forEach(
				people,
				(person) =>
					Effect.promise(() =>
						adapter.create({ data: { backupCodes: "codes", secret: "secret", userId: team[person].user.id }, model: "twoFactor" }),
					),
				{ discard: true },
			),
	);
}

export const bobSignedInLongAgo = peopleStory.trait("people", "Bob signed in on 1 January and was last here on 2 January", ({ accounts, team }) =>
	Effect.promise(() =>
		accounts.updateSession(team.Bob.token, {
			createdAt: new Date("2026-01-01T12:00:00Z"),
			updatedAt: new Date("2026-01-02T12:00:00Z"),
		}),
	),
);

export function signedInToo(names: readonly string[]) {
	return peopleStory.trait("people", `${names.length} more people have joined and signed in`, ({ join }) =>
		Effect.forEach(names, (name) => join(name, "user"), { concurrency: 4, discard: true }),
	);
}

export const adaChoseUsername = renamedStory.trait("people", "Ada chose the username AdaW; Bob has none", ({ accounts, team }) =>
	Effect.promise(() => accounts.updateUser(team.Ada.user.id, { displayUsername: "AdaW", username: "adaw" })),
);
