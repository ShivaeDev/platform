import { createServer } from "node:http";
import { NodeHttpServer } from "@effect/platform-node";
import { Deferred, Effect, Layer, PubSub, Queue, Schema, Stream } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { RpcSerialization, RpcServer } from "effect/rpc";
import { changesHandlerLayer } from "@shivaedev/contract/changesHandlerLayer.ts";
import { compareQueries } from "@shivaedev/contract/compareQueries.ts";
import { contract } from "@shivaedev/contract/contract.ts";
import type { LiveHint } from "@shivaedev/contract/live.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { querySubscription } from "@shivaedev/contract/querySubscription.ts";
import { CurrentViewer } from "@shivaedev/contract/readPolicy.ts";
import { QueryReadDenied } from "@shivaedev/contract/readPolicyErrors.ts";

class Missing extends Schema.TaggedError<Missing>()("Missing", { id: Schema.Number }) {}

export const ReadPage = contract("page", {
	commands: [command("write", { invalidates: () => [], payload: { id: Schema.Number, title: Schema.String }, success: Schema.String })],
	queries: [
		query("get", {
			payload: { id: Schema.Number },
			readPolicy: () => Effect.succeed(true),
			reads: ({ id }) => [{ _tag: "Item", collection: "pages", id }],
			rejections: { Missing },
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

const decodePage = Schema.decodeUnknownSync(Schema.Struct({ id: Schema.Number }));

export const readPageHost = Effect.gen(function* () {
	const titles = new Map([[1, "First page"]]);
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
	const changes = yield* PubSub.unbounded<LiveHint>();
	const get = Effect.fnUntraced(function* ({ id }: { readonly id: number }) {
		if (readGate !== undefined) {
			yield* Queue.offer(reading, undefined);
			yield* Deferred.await(readGate);
		}
		const title = titles.get(id);
		return title === undefined ? yield* new Missing({ id }) : title;
	});
	function second() {
		return Effect.succeed("Second page");
	}
	const application = ReadPage.application.toLayer({
		"page.get": get,
		"page.second": second,
		"page.write": ({ id, title }) =>
			Effect.gen(function* () {
				titles.set(id, title);
				yield* PubSub.publish(changes, { _tag: "Changed", keys: [{ _tag: "Item", collection: "pages", id }] });
				return title;
			}),
	});
	const handlers = Layer.merge(
		application,
		changesHandlerLayer(ReadPage, () => ({ queries }, options) => {
			const id = queries[0]?.payload.id ?? 1;

			const related = Stream.fromPubSub(changes).pipe(
				Stream.filter(
					(hint) => hint._tag === "Changed" && hint.keys.some((key) => key._tag === "Item" && queries.some(({ payload }) => payload.id === key.id)),
				),
			);
			return Stream.unwrap(
				Effect.gen(function* () {
					yield* PubSub.publish(opened, id);
					yield* Effect.fail(new QueryReadDenied({ message: "Private page" })).pipe(Effect.when(Effect.succeed(id === 3)));
					const reply = id === 2 ? yield* Deferred.await(held) : "hint";
					if (reply === "defect") {
						return Stream.die(new Error("Live page stream failed"));
					}
					const subscription = yield* querySubscription(options.rpc, queries, yield* CurrentViewer);
					const compare = compareQueries(subscription, ({ payload, query: { name } }) => (name === "get" ? get(decodePage(payload)) : second()));
					return Stream.concat(Stream.succeed({ _tag: "Resync" } as const), related).pipe(
						Stream.mapEffect((hint) => compare(hint)),
						Stream.flatMap(Stream.fromIterable),
					);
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
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP page host");
	}
	return {
		held,
		holdRead,
		opened,
		reading,
		releaseRead,
		retitle: (title: string) => titles.set(1, title),
		url: `http://127.0.0.1:${server.address.port}/rpc`,
	};
});
