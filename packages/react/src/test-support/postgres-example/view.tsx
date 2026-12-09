import { RegistryContext } from "@effect/atom-react";
import { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { reactAct } from "@shivaedev/test-story/client/reactAct.ts";
import type { AtomServices } from "#AtomServices.ts";
import { makeClient } from "#test/postgres-example/makeClient.ts";
import { OrderEditor } from "#test/postgres-example/OrderEditor.tsx";

async function interact(action: () => void) {
	await reactAct(async () => action());
}

export async function mountView(url: string, token = "alice-session") {
	window.location.href = url;
	const client = makeClient(url, token);
	const registry = AtomRegistry.make();
	// A live hint invalidates at once, so a story can wait for the refetch it causes.
	const releaseQuery = registry.mount(client.query);
	try {
		await Effect.runPromise(AtomRegistry.getResult(registry, client.query));
	} catch (error) {
		releaseQuery();
		registry.dispose();
		throw error;
	}
	const container = document.createElement("div");
	document.body.append(container);
	const root = createRoot(container);
	async function close() {
		await reactAct(async () => root.unmount());
		releaseQuery();
		registry.dispose();
		container.remove();
	}
	try {
		await reactAct(async () => root.render(createElement(RegistryContext.Provider, { value: registry }, createElement(OrderEditor, { client }))));
	} catch (error) {
		await close();
		throw error;
	}
	function input(name: string) {
		const found = container.querySelector<HTMLInputElement>(`input[name="${name}"]`);
		if (!found) {
			throw new Error(`Missing input ${name}`);
		}
		return found;
	}
	return {
		...client,
		click: (name: string) =>
			interact(() => {
				const button = [...container.querySelectorAll("button")].find((element) => element.textContent === name);
				if (!button || button.disabled) {
					throw new Error(`Button ${name} is missing or disabled`);
				}
				button.click();
			}),
		close,
		container,
		edit: (name: string, value: string) =>
			interact(() => {
				const field = input(name);
				const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
				if (setter === undefined) {
					throw new Error("Input value setter is missing");
				}
				setter.call(field, value);
				field.dispatchEvent(new Event("input", { bubbles: true }));
			}),
		input,
		nextHint: () =>
			new Promise<void>((resolve) => {
				const stop = registry.subscribe(client.status, () => {
					stop();
					resolve();
				});
			}),
		registry,
	};
}

export function call<A, E, R, TRuntimeError>(
	client: { readonly Client: { readonly runtime: Atom.AtomRuntime<R, TRuntimeError> } },
	effect: Effect.Effect<A, E, AtomServices<R>>,
) {
	const registry = AtomRegistry.make();
	return Effect.runPromise(AtomRegistry.getResult(registry, client.Client.runtime.atom(effect))).finally(() => registry.dispose());
}
