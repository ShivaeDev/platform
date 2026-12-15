import { Deferred, Effect } from "effect";
import type { PhonePlugins } from "@shivaedev/native/client/PhonePlugins.ts";
import type { Phone } from "#native/adapters/phonePlugins.ts";

export interface Silence {
	readonly asked: Deferred.Deferred<void>;
	readonly over: Deferred.Deferred<void>;
}

export function answers<A>({ silent }: Phone, plugin: keyof PhonePlugins, answer: () => Promise<A>): Promise<A> {
	const silence = silent.get(plugin);
	return silence === undefined
		? answer()
		: Effect.runPromise(Effect.andThen(Deferred.succeed(silence.asked, undefined), Deferred.await(silence.over))).then(answer);
}

export function silences(phone: Phone, plugin: keyof PhonePlugins) {
	return Effect.sync(() => {
		const silence = { asked: Deferred.makeUnsafe<void>(), over: Deferred.makeUnsafe<void>() };
		phone.silent.set(plugin, silence);
		return {
			asked: Deferred.await(silence.asked),
			ends: Effect.suspend(() => {
				phone.silent.delete(plugin);
				return Effect.asVoid(Deferred.succeed(silence.over, undefined));
			}),
		};
	});
}
