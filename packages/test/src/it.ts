import { it as effectIt } from "@effect/vitest";
import type { TestAPI } from "vitest";
import { bodyTester } from "#adapters/bodyTester.ts";
import type { EffectIt } from "#types.ts";

const testers: Record<PropertyKey, unknown> = {};

const vitestTests = new Proxy<TestAPI>(effectIt, {
	get: (target, key, receiver) => (Object.hasOwn(testers, key) ? testers[key] : Reflect.get(target, key, receiver)),
	set: (_target, key, value) => Reflect.set(testers, key, value),
});

export const it: EffectIt = Object.assign(vitestTests, {
	effect: bodyTester("test"),
	live: bodyTester("live"),
});
