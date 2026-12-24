import { gzipSync } from "node:zlib";
import { Effect } from "effect";
import { CircuitBreaker } from "effect/persistence";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import type { OwnKey } from "#reportRefusedKey.ts";
import { appVerbs } from "#test/outside-api/appVerbs.ts";
import { createEngine } from "#test/outside-api/engine.ts";
import { pageVerbs } from "#test/outside-api/pageVerbs.ts";

export const outsideApi = storyKit({
	clock: "test",
	create: createEngine,
	inspect: ({ failures, settings }) => ({ failures, settings }),
	name: "an app that calls an outside API",
	stages: ["given"],
	verbs: (engine, story) => {
		engine.api.service.narrate(story.tell);
		return { ...appVerbs(engine, story), ...pageVerbs(engine, story) };
	},
});

export const keepsAnswers = outsideApi.trait("given", "the app keeps each answer for one minute", ({ settings }) => {
	settings.cacheFor = "1 minute";
});

export function paysFor(source: string, ownKey: OwnKey) {
	return outsideApi.trait("given", `the app calls ${source} with its own key for ${ownKey.service}, set in ${ownKey.setting}`, ({ settings }) => {
		settings.ownKeys.set(source, ownKey);
	});
}

export const setsNoTimeout = outsideApi.trait("given", "the app sets no timeout", ({ settings }) => {
	settings.timeout = undefined;
});

export const breakerAfterTwo = outsideApi.trait(
	"given",
	"a circuit breaker opens for 30 seconds after two failures in a row",
	function* ({ settings }) {
		settings.breaker = yield* CircuitBreaker.make({ openDuration: "30 seconds", tripPolicy: CircuitBreaker.consecutive(2) }).pipe(
			Effect.provide(CircuitBreaker.layerStoreMemory()),
		);
	},
);

export function answers(path: string, status: number, body: unknown, headers: Readonly<Record<string, string>> = {}) {
	const named = Object.entries(headers).map(([name, value]) => `, ${name}: ${value}`);
	return outsideApi.trait("given", `${path} answers HTTP ${status} ${JSON.stringify(body).slice(0, 100)}${named.join("")}`, ({ api }) => {
		api.scripted.set(path, { body, headers, status });
	});
}

export function answersText(
	path: string,
	status: number,
	text: string | Uint8Array,
	described: string,
	headers: Readonly<Record<string, string>> = {},
) {
	return outsideApi.trait("given", `${path} answers HTTP ${status} with ${described}`, ({ api }) => {
		api.scripted.set(path, { chunks: text.length === 0 ? [] : [text], headers, status });
	});
}

export function answersGzip(path: string, text: string, described: string) {
	return answersText(path, 200, gzipSync(text), `${described}, packed with gzip`, { "content-encoding": "gzip" });
}

export function neverEnds(path: string, status: number, start: string, described: string, headers: Readonly<Record<string, string>> = {}) {
	return outsideApi.trait("given", `${path} answers HTTP ${status}, sends ${described} and never ends`, function* ({ api }) {
		const gate = Promise.withResolvers<void>();
		yield* Effect.addFinalizer(() => Effect.sync(() => gate.resolve()));
		async function* chunks() {
			yield start;
			await gate.promise;
		}
		api.scripted.set(path, {
			get chunks() {
				return chunks();
			},
			headers,
			status,
		});
	});
}

export function loses(food: string, moment: "before it answers" | "after its headers") {
	return outsideApi.trait("given", `the API loses the connection ${moment} about ${food}`, ({ api }) =>
		api.service.scriptFault("asks", { kind: moment === "before it answers" ? "drop" : "reset" }, { params: { path: `foods/${food}` }, repeat: true }),
	);
}

export function staysSilent(food: string, part: "headers" | "body") {
	return outsideApi.trait("given", `the API never sends the ${part} about ${food}`, function* ({ api: { service }, silences }) {
		const scope = { params: { path: `foods/${food}` } };
		silences.set(food, yield* part === "headers" ? service.hold("asks", scope) : service.stall("asks", scope));
	});
}

export function recovers(path: string) {
	return outsideApi.trait("given", `${path} answers as usual again`, ({ api }) => {
		api.scripted.delete(path);
	});
}
