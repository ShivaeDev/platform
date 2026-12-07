import * as NodeServices from "@effect/platform-node/NodeServices";
import { Effect, Fiber, Layer, Stream, Tracer } from "effect";
import { requireFeatures } from "@shivaedev/agent/agent.ts";
import { Backend } from "@shivaedev/agent/backend.ts";
import type { BackendFailure, ReadFailure } from "@shivaedev/agent/failures.ts";
import type { Receipt } from "@shivaedev/agent/run.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { opencode } from "#opencode.ts";
import { scriptedPeer } from "#test/peer.ts";

// The HTTP client names its own spans after the request method.
const HTTP_METHOD = /^[A-Z]+$/u;
function input(text: string) {
	return { parts: [{ text, type: "text" as const }] as const };
}
type ModelListing =
	| { readonly models: readonly string[]; readonly outcome: "listed" }
	| { readonly message: string; readonly outcome: "backend unavailable" | "protocol failure" };
function listing(list: Effect.Effect<readonly { readonly id: string }[], ReadFailure>): Effect.Effect<ModelListing> {
	return list.pipe(
		Effect.map((choices): ModelListing => ({ models: choices.map((choice) => choice.id), outcome: "listed" })),
		Effect.catchTags({
			"BackendUnavailable": (error) => Effect.succeed<ModelListing>({ message: error.message, outcome: "backend unavailable" }),
			"ProtocolFailure": (error) => Effect.succeed<ModelListing>({ message: error.message, outcome: "protocol failure" }),
		}),
	);
}
export const openCode = storyKit({
	create: () =>
		Effect.gen(function* () {
			const peer = yield* scriptedPeer;
			const spanNames: string[] = [];
			const tracer = Tracer.make({
				span: (options) => {
					spanNames.push(options.name);
					return new Tracer.NativeSpan(options);
				},
			});
			const context = yield* Layer.build(opencode({ cwd: "/project", url: peer.url })).pipe(Effect.withTracer(tracer));
			const backend = yield* Backend.pipe(Effect.provide(context));
			const agent = yield* requireFeatures(["sessions", "queuedInput", "steering", "interruption", "models"]).pipe(
				Effect.provideService(Backend, backend),
			);
			const receipts = new Map<string, Receipt>();
			const deliveries = new Map<string, Fiber.Fiber<void, BackendFailure>>();
			const listings: Fiber.Fiber<ModelListing>[] = [];
			return { agent, deliveries, listings, peer, receipts, spanNames, tracer };
		}),
	layer: NodeServices.layer,
	name: "OpenCode protocol",
	outboundPassthrough: true,
	stages: ["backend"],
	verbs: (engine, story) => {
		function receipt(name: string) {
			const value = engine.receipts.get(name);
			if (value === undefined) {
				throw new Error(`no run ${name}`);
			}
			return value;
		}
		return {
			abort: (name: string) => engine.agent.interruption.interrupt(receipt(name)),
			aMinutePasses: () => {
				story.tell("a minute passes without an answer");
				const pending = engine.listings.at(-1);
				return pending === undefined
					? Effect.die("no model listing is in flight")
					: untilTimer("1 minute").pipe(Effect.andThen(passes("1 minute", Fiber.join(pending))));
			},
			closeEvents: engine.peer.closeEvents,
			delivered: (text: string) => {
				const fiber = engine.deliveries.get(text);
				return fiber === undefined ? Effect.die("delivery was never queued") : Fiber.join(fiber);
			},
			deliveryResult: (text: string) => {
				const fiber = engine.deliveries.get(text);
				return fiber === undefined
					? Effect.die("delivery was never queued")
					: Fiber.join(fiber).pipe(
							Effect.as("delivered"),
							Effect.catchTag("ProtocolFailure", (error) => Effect.succeed(error.message)),
						);
			},
			emit: engine.peer.emit,
			emitOfSize: (session: string, type: string, mebibytes: number) => {
				story.tell(`the peer sends ${session} a ${type} event padded to ${mebibytes} MiB`);
				return engine.peer.emit(session, type, { padding: "x".repeat(mebibytes * 1024 * 1024) });
			},
			eventStream: (name: string) =>
				engine.agent.events(receipt(name)).pipe(
					Stream.takeUntil((event) => event.raw?.kind === "story.barrier"),
					Stream.map((event) => event.raw?.kind ?? event.type),
					Stream.runCollect,
					Effect.map((kinds) => ({ kinds, outcome: "delivered" })),
					Effect.catchTag("ProtocolFailure", (error) => Effect.succeed({ message: error.message, outcome: "protocol failure" })),
				),
			events: (name: string) =>
				engine.agent.events(receipt(name)).pipe(
					Stream.takeUntil((event) => event.raw?.kind === "story.barrier"),
					Stream.runCollect,
				),
			inspect: (name: string) => engine.agent.inspect(receipt(name)),
			listModels: () => listing(engine.agent.models.list).pipe(Effect.withTracer(engine.tracer)),
			listModelsInFlight: () =>
				Effect.gen(function* () {
					story.tell("the application lists models");
					engine.listings.push(yield* listing(engine.agent.models.list).pipe(Effect.forkScoped({ startImmediately: true })));
				}),
			models: () => engine.agent.models.list,
			operationSpans: () => Effect.sync(() => engine.spanNames.filter((name) => !HTTP_METHOD.test(name))),
			queue: (name: string, text: string) =>
				Effect.gen(function* () {
					story.tell(`${name} queues ${text}`);
					engine.deliveries.set(
						text,
						yield* engine.agent.queuedInput.queue(receipt(name), input(text)).pipe(Effect.forkScoped({ startImmediately: true })),
					);
				}),
			reconcile: (name: string) => engine.agent.reconcile(name),
			request: () => engine.peer.request,
			resume: (name: string, session: string, text: string) =>
				Effect.gen(function* () {
					story.tell(`${name} resumes ${session}`);
					const result = yield* engine.agent.sessions.resume(
						{ value: session, version: 1 },
						{ cwd: "/project", input: input(text), operationId: name },
					);
					engine.receipts.set(name, result);
				}),
			start: (name: string, text: string, model?: string, effort?: string) =>
				Effect.gen(function* () {
					story.tell(`${name} starts ${text}`);
					const result = yield* engine.agent.start({
						cwd: "/project",
						input: input(text),
						operationId: name,
						...(model === undefined ? {} : { model }),
						...(effort === undefined ? {} : { effort }),
					});
					engine.receipts.set(name, result);
				}).pipe(
					Effect.withTracer(engine.tracer),
					Effect.catchTags({
						"Rejected": (error) => Effect.succeed({ outcome: "refused", providerCode: error.providerCode }),
						"UnknownAcceptance": (error) => Effect.succeed({ operationId: error.operationId, outcome: "acceptance unknown" }),
					}),
				),
			steer: (name: string, text: string) => engine.agent.steering.steer(receipt(name), input(text)),
		};
	},
});
export const lostAcknowledgement = openCode.trait("backend", "the peer drops prompt acknowledgements", (engine) => {
	engine.peer.promptResponse("drop");
});
export const refusedPrompt = openCode.trait("backend", "the peer refuses prompt delivery", (engine) => {
	engine.peer.promptResponse("refuse");
});
export const stalledCatalogue = openCode.trait("backend", "the peer never answers the model catalogue", (engine) => {
	engine.peer.catalogueResponse("stall");
});
export const oversizedCatalogue = openCode.trait("backend", "the peer answers the model catalogue with 9 MiB", (engine) => {
	engine.peer.catalogueResponse("oversized");
});
