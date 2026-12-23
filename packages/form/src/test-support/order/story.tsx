import { Clock, Deferred, type Duration, Effect, Redacted, Semaphore } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { TestClock } from "effect/testing";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { type DraftSession, draftSession } from "#adapters/draftSession.ts";
import { form } from "#form.ts";
import { browser } from "#test/order/browser.ts";
import { Order, type TypedOrder } from "#test/order/Order.ts";
import { type OrderForm, Screen } from "#test/order/Screen.tsx";
import { hold, orderServer, type Refusal } from "#test/order/server.ts";

const THIS_ORDER = "order";

const saved: TypedOrder = {
	again: Redacted.make(""),
	boxes: { least: "10", most: "20" },
	name: "Ada",
	parts: [
		{ id: 1, text: "Bell" },
		{ id: 2, text: "Chain" },
		{ id: 3, text: "Tyre" },
	],
	password: Redacted.make(""),
	photo: null,
};

interface Engine extends ReturnType<typeof orderServer> {
	readonly browser: ReturnType<typeof browser>;
	keepsDrafts: boolean;
	nobodySignedIn: boolean;
	readonly now: () => number;
	opensWith: TypedOrder;
	page: Effect.Success<ReturnType<typeof newPage>> | undefined;
	readonly queue: Semaphore.Semaphore;
	session: DraftSession;
	takesServerSpelling: boolean;
}

function newForm(engine: Engine, session: DraftSession, key = THIS_ORDER): OrderForm {
	return form(Order, {
		initialValues: engine.opensWith,
		onSubmit: engine.save,
		runtime: Atom.runtime(engine.names),
		...(engine.keepsDrafts ? { persistedDraft: { key, session: engine.nobodySignedIn ? undefined : session } } : {}),
		...(engine.takesServerSpelling ? { savedValues: (stored: TypedOrder) => stored } : {}),
	});
}

function signIn(engine: Pick<Engine, "browser" | "now" | "queue">, person: string) {
	return draftSession(person, { now: engine.now, queue: engine.queue, storage: engine.browser.storage });
}

function newPage(engine: Engine) {
	const order = newForm(engine, engine.session);
	return Effect.map(render(<Screen order={order} />), (view) => ({ order, view }));
}

function openPage({ page }: Engine) {
	if (page === undefined) {
		throw new Error("The order form opens after the traits have prepared it");
	}
	return page;
}

const kit = storyKit({
	after: {
		preparing: (engine: Engine) =>
			Effect.gen(function* () {
				engine.page = yield* newPage(engine);
			}),
	},
	clock: "test",
	*create() {
		const clock = yield* Clock.Clock;
		const window = { browser: browser(), now: () => clock.currentTimeMillisUnsafe(), queue: yield* Semaphore.make(1) };
		const engine: Engine = {
			...orderServer(),
			...window,
			keepsDrafts: false,
			nobodySignedIn: false,
			opensWith: saved,
			page: undefined,
			session: signIn(window, "ada"),
			takesServerSpelling: false,
		};
		return engine;
	},
	inspect: ({ browser: { stored }, page, server }) => ({ screen: page?.view.container.innerHTML, server, stored: stored() }),
	name: "order form",
	stages: ["preparing"],
	verbs: (engine: Engine, { tell }) => {
		const { server } = engine;
		const driver = screenDriver({ act: reactAct, root: () => openPage(engine).view.container, tell });
		const otherForms = AtomRegistry.make();
		let waiting = hold();
		function container() {
			return openPage(engine).view.container;
		}
		function finished(action: "submit" | "validate") {
			const { order, view } = openPage(engine);
			return act(Effect.exit(AtomRegistry.getResult<unknown, unknown>(view.registry, order[action], { suspendOnWaiting: true })));
		}
		function press(name: string) {
			return driver.click({ name, role: "button" });
		}
		function typesElsewhere(order: OrderForm, name: string) {
			return act(
				Effect.sync(() => {
					otherForms.mount(order.dirty);
					order.change("name", name);
				}),
			);
		}
		return {
			addsPart: (text: string) => press("Add a part at the top").pipe(Effect.andThen(driver.enter({ label: "Part 1" }, text))),
			checkAnswer: () => Effect.sync((): unknown => JSON.parse(container().querySelector("output")?.textContent || "null")),
			checks: () => press("Check").pipe(Effect.andThen(finished("validate"))),
			closes: () => openPage(engine).view.unmount,
			discards: () => press("Discard"),
			fields: () =>
				Effect.sync(() =>
					Object.fromEntries([...container().querySelectorAll("label")].map((label) => [label.textContent, label.querySelector("input")?.value])),
				),
			givenUp: () => Effect.sync(() => server.givenUp),
			inUse: () => Effect.sync(() => [...server.inUse]),
			leaves: (label: string) => driver.focus({ label }).pipe(Effect.andThen(driver.blur({ label }))),
			messages: () => Effect.sync(() => [...container().querySelectorAll("[role=alert]")].map((message) => message.textContent)),
			movesPartToTop: (place: number) => press(`Move part ${place} to the top`),
			nameAnswerArrives: (typed: string) => {
				tell(`the answer about the name ${JSON.stringify(typed)} arrives`);
				const slow = server.slowNames.get(typed) ?? hold();
				return act(
					Deferred.await(slow.arrived).pipe(Effect.andThen(Deferred.succeed(slow.release, undefined)), Effect.andThen(Deferred.await(slow.answered))),
				);
			},
			// A page load without this form, so nothing here has read the draft yet.
			opensAnotherPage: () => {
				tell("load another page, which has no order form");
				return Effect.andThen(
					openPage(engine).view.unmount,
					act(
						Effect.sync(() => {
							engine.session = signIn(engine, engine.session.id);
							engine.session.sweep();
						}),
					),
				);
			},
			passwordsReceived: () => Effect.sync(() => server.stored.map(({ password }) => Redacted.value(password))),
			photo: () => Effect.sync(() => openPage(engine).order.values.value.photo?.name),
			picksPhoto: (name: string) => {
				tell(`pick the photo ${name}`);
				return act(Effect.sync(() => openPage(engine).order.change("photo", new File(["pixels"], name))));
			},
			reloads: Effect.fnUntraced(function* (changes: Partial<TypedOrder> = {}) {
				tell(`reload the page while the server has the order with ${JSON.stringify(changes)}`);
				yield* openPage(engine).view.unmount;
				engine.opensWith = { ...saved, ...changes };
				engine.page = yield* newPage(engine);
			}),
			removesPart: (place: number) => press(`Remove part ${place}`),
			saves: () => press("Save").pipe(Effect.andThen(finished("submit"))),
			savesAndWaits: () => {
				waiting = hold();
				server.held = waiting;
				return press("Save").pipe(Effect.andThen(act(Deferred.await(waiting.arrived))));
			},
			serverAcceptsEverything: () =>
				Effect.sync(() => {
					tell("the server no longer refuses anything");
					server.refusals.length = 0;
				}),
			serverAnswers: () => {
				tell("the server answers the save it held");
				return Effect.andThen(Deferred.succeed(waiting.release, undefined), finished("submit"));
			},
			serverSends: (changes: Partial<TypedOrder>) => {
				tell(`the server sends the order with ${JSON.stringify(changes)}`);
				return act(Effect.sync(() => openPage(engine).order.receive({ ...saved, ...changes })));
			},
			signsInAs: (person: string) =>
				Effect.sync(() => {
					tell(`${person} signs in on the same browser`);
					engine.session = signIn(engine, person);
					engine.session.sweep();
				}),
			signsOut: () => {
				tell("sign out");
				return act(Effect.sync(() => engine.session.drop()));
			},
			spoilsTheDraft: () =>
				Effect.sync(() => {
					tell("something writes over half of the stored draft");
					engine.browser.spoils();
				}),
			storageCatchesUp: (writes: number) => {
				tell(`the storage finishes the slow write, ${writes} in all`);
				return act(engine.browser.finishesTheSlowWrite(writes));
			},
			storedDraft: () => Effect.sync(engine.browser.stored),
			storedOrders: () => Effect.sync(() => server.stored.map(({ again: _again, password: _password, photo: _photo, ...stored }) => stored)),
			types: (label: string, text: string) => driver.enter({ label }, text),
			typesInAnotherForm: (person: string, name: string, key = THIS_ORDER) => {
				tell(`${person} types the name ${name} in another form, for ${key === THIS_ORDER ? "the same order" : key}`);
				return typesElsewhere(newForm(engine, person === engine.session.id ? engine.session : signIn(engine, person), key), name);
			},
			typesInAnotherWindow: (name: string) => {
				tell(`type the name ${name} in another window, which this one has not heard of yet`);
				return typesElsewhere(
					newForm(
						engine,
						draftSession(engine.session.id, { now: engine.now, queue: Semaphore.makeUnsafe(1), storage: engine.browser.anotherWindow }),
					),
					name,
				);
			},
			unsaved: () => Effect.sync(() => container().textContent.includes("Unsaved changes")),
			valuesInTheForm: () => Effect.sync(() => JSON.stringify(openPage(engine).order.values.value)),
			waits: (duration: Duration.Input) => {
				tell(`wait ${String(duration)}`);
				return TestClock.adjust(duration);
			},
		};
	},
});

export const orders = { it: kit.it };

export const keepsDrafts = kit.trait("preparing", "the form keeps drafts", (engine) => {
	engine.keepsDrafts = true;
});

export const nobodySignedIn = kit.trait("preparing", "nobody is signed in", (engine) => {
	engine.nobodySignedIn = true;
});

export const nextWriteIsSlow = kit.trait("preparing", "the storage takes its time over the next write", (engine) => {
	engine.browser.slowsDownTheNextWrite();
});

export function orderOpensWith(values: Partial<TypedOrder>) {
	return kit.trait("preparing", `the order opens with ${JSON.stringify(values)}`, (engine) => {
		engine.opensWith = { ...saved, ...values };
	});
}

export function nameTaken(name: string) {
	return kit.trait("preparing", `${name} is taken`, ({ server }) => {
		server.taken.add(name);
	});
}

export function nameAnsweredLate(...names: readonly string[]) {
	return kit.trait("preparing", `the server is slow to say whether ${names.join(" and ")} can be used`, ({ server }) => {
		for (const name of names) {
			server.slowNames.set(name, hold());
		}
	});
}

export const takesServerSpelling = kit.trait("preparing", "the form takes over how the server spells what it saved", (engine) => {
	engine.takesServerSpelling = true;
});

function refuses(line: string, refusal: Refusal) {
	return kit.trait("preparing", line, ({ server }) => {
		server.refusals.push(refusal);
	});
}

export function nameRefused(name: string, message: string) {
	return refuses(`the server refuses the name ${name}`, { message, place: (order) => (order.name === name ? "name" : undefined) });
}

export function partRefused(text: string, message: string) {
	return refuses(`the server refuses the part ${text}`, {
		message,
		place: ({ parts }) => {
			const index = parts.findIndex((part) => part.text === text);
			return index === -1 ? undefined : ["parts", index, "text"];
		},
	});
}

export function missingNoteRefused(message: string) {
	return refuses("the server refuses an order without a note", { message, place: (order) => (order.note === undefined ? "note" : undefined) });
}

export function savesFail(message: string) {
	return kit.trait("preparing", `every save fails: ${message}`, ({ server }) => {
		server.failure = message;
	});
}
