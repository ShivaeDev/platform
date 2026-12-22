import { Deferred, Effect, Redacted } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { act, render } from "@shivaedev/test-story/client/adapters/react.ts";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { form } from "#form.ts";
import { Order, type TypedOrder } from "#test/order/Order.ts";
import { type OrderForm, Screen } from "#test/order/Screen.tsx";
import { hold, orderServer, type Refusal } from "#test/order/server.ts";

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
};

function newEngine() {
	return { ...orderServer(), opensWith: saved, takesServerSpelling: false };
}

type Settings = ReturnType<typeof newEngine>;

interface Engine extends Settings {
	order: OrderForm | undefined;
	view: Effect.Success<ReturnType<typeof render>> | undefined;
}

function opened(engine: Engine) {
	const { order, view } = engine;
	if (order === undefined || view === undefined) {
		throw new Error("The order form opens after the traits have prepared it");
	}
	return { order, view };
}

const kit = storyKit({
	after: {
		preparing: (engine: Engine) =>
			Effect.gen(function* () {
				engine.order = form(Order, {
					initialValues: engine.opensWith,
					onSubmit: engine.save,
					runtime: Atom.runtime(engine.names),
					...(engine.takesServerSpelling ? { savedValues: (stored: TypedOrder) => stored } : {}),
				});
				engine.view = yield* render(<Screen order={engine.order} />);
			}),
	},
	create: (): Engine => ({ ...newEngine(), order: undefined, view: undefined }),
	inspect: ({ server, view }) => ({ screen: view?.container.innerHTML, server }),
	name: "order form",
	stages: ["preparing"],
	verbs: (engine: Engine, { tell }) => {
		const { server } = engine;
		const { order, view } = opened(engine);
		const driver = screenDriver({ act: reactAct, root: view.container, tell });
		let waiting = hold();
		function finished(result: OrderForm["submit"] | OrderForm["validate"]) {
			return act(Effect.exit(AtomRegistry.getResult<unknown, unknown>(view.registry, result, { suspendOnWaiting: true })));
		}
		function press(name: string) {
			return driver.click({ name, role: "button" });
		}
		return {
			addsPart: (text: string) => press("Add a part at the top").pipe(Effect.andThen(driver.enter({ label: "Part 1" }, text))),
			checkAnswer: () => Effect.sync((): unknown => JSON.parse(view.container.querySelector("output")?.textContent || "null")),
			checks: () => press("Check").pipe(Effect.andThen(finished(order.validate))),
			closes: () => view.unmount,
			discards: () => press("Discard"),
			fields: () =>
				Effect.sync(() =>
					Object.fromEntries([...view.container.querySelectorAll("label")].map((label) => [label.textContent, label.querySelector("input")?.value])),
				),
			givenUp: () => Effect.sync(() => server.givenUp),
			inUse: () => Effect.sync(() => [...server.inUse]),
			leaves: (label: string) => driver.focus({ label }).pipe(Effect.andThen(driver.blur({ label }))),
			messages: () => Effect.sync(() => [...view.container.querySelectorAll("[role=alert]")].map((message) => message.textContent)),
			movesPartToTop: (place: number) => press(`Move part ${place} to the top`),
			nameAnswerArrives: (typed: string) => {
				tell(`the answer about the name ${JSON.stringify(typed)} arrives`);
				const slow = server.slowNames.get(typed) ?? hold();
				return act(
					Deferred.await(slow.arrived).pipe(Effect.andThen(Deferred.succeed(slow.release, undefined)), Effect.andThen(Deferred.await(slow.answered))),
				);
			},
			removesPart: (place: number) => press(`Remove part ${place}`),
			saves: () => press("Save").pipe(Effect.andThen(finished(order.submit))),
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
				return Effect.andThen(Deferred.succeed(waiting.release, undefined), finished(order.submit));
			},
			serverSends: (changes: Partial<TypedOrder>) => {
				tell(`the server sends the order with ${JSON.stringify(changes)}`);
				return act(Effect.sync(() => order.receive({ ...saved, ...changes })));
			},
			storedOrders: () => Effect.sync(() => server.stored.map(({ again: _again, password: _password, ...stored }) => stored)),
			types: (label: string, text: string) => driver.enter({ label }, text),
			unsaved: () => Effect.sync(() => view.container.textContent.includes("Unsaved changes")),
		};
	},
});

export const orders = { it: kit.it };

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
