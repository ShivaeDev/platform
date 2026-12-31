import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Deferred, Effect, Layer, PubSub, Queue, Schema, Stream } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { changesHandlerLayer } from "@shivaedev/contract/changesHandlerLayer.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import { newAnswers } from "@shivaedev/contract/newAnswers.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { querySubscription } from "@shivaedev/contract/querySubscription.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { QueryReadDenied } from "@shivaedev/contract/readPolicyErrors.ts";

export const ReadPage = contract("page", {
	commands: [command("write", { invalidates: () => [], payload: { id: Schema.Number, title: Schema.String }, success: Schema.String })],
	queries: [
		query("get", {
			payload: { id: Schema.Number },
			readPolicy: () => Effect.succeed(true),
			reads: ({ id }) => [{ _tag: "Item", collection: "pages", id }],
			success: Schema.String,
		}),
		query("second", {
			payload: { id: Schema.Number },
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			success: Schema.String,
		}),
	],
});

export const readPageHost = Effect.gen(function* () {
	let firstTitle = "First page";
	const held = yield* Deferred.make<"hint" | "defect">();
	let readGate: Deferred.Deferred<void> | undefined;
	const reading = yield* Queue.unbounded<void>();
	function holdRead() {
		readGate = Deferred.makeUnsafe<void>();
	}
	function releaseRead() {
		if (readGate === undefined) {
			throw new Error("No page read is held");
		}
		Effect.runSync(Deferred.succeed(readGate, undefined));
		readGate = undefined;
	}
	const opened = yield* PubSub.unbounded<number>();
	const changes = yield* PubSub.unbounded<number>();
	const get = Effect.fnUntraced(function* () {
		if (readGate !== undefined) {
			yield* Queue.offer(reading, undefined);
			yield* Deferred.await(readGate);
		}
		return firstTitle;
	});
	function second() {
		return Effect.succeed("Second page");
	}
	const application = ReadPage.application.toLayer({
		"page.get": get,
		"page.second": second,
		"page.write": ({ id, title }) =>
			Effect.gen(function* () {
				firstTitle = title;
				yield* PubSub.publish(changes, id);
				return title;
			}),
	});
	const handlers = Layer.merge(
		application,
		changesHandlerLayer(ReadPage, () => ({ queries: [reference] }, options) => {
			const { id } = reference.payload;
			const related = Stream.fromPubSub(changes).pipe(Stream.filter((changed) => changed === id));
			return Stream.unwrap(
				Effect.gen(function* () {
					yield* PubSub.publish(opened, id);
					yield* Effect.fail(new QueryReadDenied({ message: "Private page" })).pipe(Effect.when(Effect.succeed(id === 3)));
					const reply = id === 2 ? yield* Deferred.await(held) : "hint";
					if (reply === "defect") {
						return Stream.die(new Error("Live page stream failed"));
					}
					const { request } = yield* querySubscription(options.rpc, reference, yield* CurrentViewer);
					const answers = newAnswers(request);
					const run = reference.query === "get" ? get : second;
					return Stream.concat(Stream.succeed(id), related).pipe(Stream.mapEffect(() => Effect.flatMap(run(), answers.compare)));
				}),
			);
		}).pipe(Layer.provide(application)),
	);
	const routes = RpcServer.layerHttp({ group: ReadPage, path: "/rpc", protocol: "websocket" }).pipe(
		Layer.provide([handlers, RpcSerialization.layerNdjson]),
	);
	const context = yield* Layer.build(
		HttpRouter.serve(routes, { disableLogger: true }).pipe(Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 }))),
	);
	const server = yield* HttpServer.HttpServer.pipe(Effect.provide(context));
	return {
		held,
		holdRead,
		opened,
		reading,
		releaseRead,
		url: `${HttpServer.formatAddress(server.address)}/rpc`,
	};
});
