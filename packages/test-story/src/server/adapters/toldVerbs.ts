import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Predicate from "effect/Predicate";
import { words } from "#server/answers.ts";
import { briefly, isPlainObject } from "#server/briefly.ts";
import { callSite } from "#server/callSite.ts";
import type { Narration } from "#server/narration.ts";
import { runningVerb, type VerbCall, whileRunning } from "#server/runningVerb.ts";

function runsLater(answer: unknown): answer is Effect.Effect<unknown, unknown, unknown> {
	return typeof answer === "object" && Effect.isEffect(answer) && !Exit.isExit(answer) && !(answer instanceof Error);
}

function toldVerb(verb: object, name: string, narration: Narration): object {
	return new Proxy(verb, {
		apply: (target, self, input: unknown[]) => {
			const site = callSite();
			narration.visit(site);
			if (typeof target !== "function") {
				return undefined;
			}
			if ((narration.calling ?? runningVerb()) !== undefined) {
				return Reflect.apply(target, self, input);
			}
			const call: VerbCall = { running: true };
			narration.tellCall(call, [name, briefly(input)].join(" ").trim(), site);
			narration.calling = call;
			let answer: unknown;
			try {
				answer = Reflect.apply(target, self, input);
			} finally {
				narration.calling = undefined;
			}
			if (runsLater(answer)) {
				return whileRunning(answer, call);
			}
			if (isReading(answer)) {
				narration.dropCall(call);
			}
			return answer;
		},
	});
}

function hasVerbs(value: Record<string, unknown>): boolean {
	return Object.values(Object.getOwnPropertyDescriptors(value)).some((each) => typeof each.value === "function");
}

// The assertion that failed already shows what a readout answered.
function isReading(answer: unknown): boolean {
	const acts = Predicate.isPromise(answer) || Predicate.hasProperty(answer, "next") || (isPlainObject(answer) && hasVerbs(answer));
	return answer !== undefined && !acts;
}

function told(value: unknown, name: string, narration: Narration): unknown {
	if (typeof value === "function") {
		return toldVerb(value, name, narration);
	}
	if (!(isPlainObject(value) && hasVerbs(value))) {
		return value;
	}
	return new Proxy(value, {
		get: (target, key) => {
			const member: unknown = Reflect.get(target, key);
			const fixed = Object.getOwnPropertyDescriptor(target, key)?.configurable === false;
			return fixed || typeof key === "symbol" ? member : told(member, `${name} ${words(key)}`, narration);
		},
	});
}

export function toldVerbs(verbs: object, narration: Narration): PropertyDescriptorMap {
	const descriptors = Object.getOwnPropertyDescriptors(verbs);
	return Object.fromEntries(
		Object.entries(descriptors).map(([name, descriptor]: [string, PropertyDescriptor]) => [
			name,
			"value" in descriptor ? { ...descriptor, value: told(descriptor.value, words(name), narration) } : descriptor,
		]),
	);
}
