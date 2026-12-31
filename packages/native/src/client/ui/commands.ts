import { Effect } from "effect";
import { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { contractOf } from "@shivaedev/client/ui/runningApp.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { openedPhoneSettings } from "#client/phoneSettings.ts";
import { askedForPush, pushPermission } from "#client/pushPermission.ts";
import { declinedNews } from "#client/ui/declinedNews.ts";

interface Chosen {
	readonly kind: string;
	readonly silent?: boolean;
	readonly wanted: boolean;
}

function chosen(choice: Chosen) {
	return Effect.flatMap(contractOf(Phones), (phones) => phones.choose.run(choice));
}

export const choose = { name: "Phones.choose", run: chosen };

export const askPerson = { name: "Phones.askPerson", run: (_: undefined) => askedForPush };

export const openSettings = { name: "Phones.openSettings", run: (_: undefined) => openedPhoneSettings };

export const decline = {
	name: "Phones.decline",
	run: ({ kind }: { readonly kind: string }) => Effect.map(AtomRegistry, (registry) => registry.set(declinedNews, kind)),
};

// The phone asks first where nobody has asked the person yet. What they want is kept also when they refuse the phone, so the kind comes once
// they allow it there. It is not kept when the phone could not ask, and then the offer stays for another try.
export const turnOn = {
	name: "Phones.turnOn",
	run: Effect.fnUntraced(function* ({ kind, wanted }: { readonly kind: string; readonly wanted: boolean }) {
		const registry = yield* AtomRegistry;
		if (registry.get(pushPermission).status === "off") {
			yield* askedForPush;
		}
		if (!wanted) {
			yield* chosen({ kind, wanted: true });
		}
	}),
};

export const phoneFails = { failures: { NativeFailed: () => ({ message: "That did not work. Try again later." }) } };
