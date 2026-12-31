import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { UiAtom } from "effect/ui";
import type { ClientContract, ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Auth } from "#Auth.ts";
import type { AppClient } from "#ui/connect.ts";
import type { ForSignedIn, NameOf, NeedsContract } from "#ui/needs.ts";

export interface Running {
	readonly auth: Auth;
	readonly client: AppClient;
}

// What `sessionApp` was made with, for the ready parts that a package brings. A view and the body of a sent command see only the registry.
export const runningApp = Atom.keepAlive(Atom.make<Running | undefined>(undefined));

export const RunningApp = UiAtom.share(runningApp, { name: "RunningApp" });

const running = Effect.flatMap(AtomRegistry, (registry) => {
	const app = registry.get(runningApp);
	return app === undefined ? Effect.die("No app is open") : Effect.succeed(app);
});

export const appAuth: Effect.Effect<Auth, never, AtomRegistry> = Effect.map(running, ({ auth }) => auth);

// Its type asks for the contract, and for somebody signed in: a form or a `sends` that runs this hands both on to the page.
export function contractOf<TContract extends ClientContract>(
	contract: TContract,
): Effect.Effect<ContractClient<TContract>, never, AtomRegistry | ForSignedIn | NeedsContract<NameOf<TContract>>> {
	return Effect.flatMap(running, ({ client }) => {
		const found = client.clientFor(contract);
		return found === undefined ? Effect.die(`The app is not connected with ${contract.declaration.name}`) : Effect.succeed(found);
	});
}
