import { Effect, Schema } from "effect";
import { RpcSerialization } from "effect/rpc";
import type { WebSocketEvent, WebSocketLike } from "effect/socket/Socket";
import type { replyGates } from "#contract/replyGates.ts";

type Gates = Pick<Effect.Success<typeof replyGates>, "asked" | "keeps">;
type Listener = (event: WebSocketEvent) => void;

const Id = Schema.Union([Schema.String, Schema.Number]);
const isCall = Schema.is(Schema.Struct({ _tag: Schema.Literal("Request"), id: Id, tag: Schema.String }));
const isReply = Schema.is(Schema.Struct({ _tag: Schema.Literals(["Chunk", "Exit"]), requestId: Id }));

function frameOf(data: unknown) {
	if (typeof data === "string") {
		return data;
	}
	if (data instanceof ArrayBuffer) {
		return new Uint8Array(data);
	}
	throw new Error("The host sent a frame that is neither text nor an ArrayBuffer");
}

// Each new connection counts its calls from the start again, so a call is known by its socket as well.
export function heldSocket(socket: WebSocketLike, name: string, { asked, keeps }: Gates): WebSocketLike {
	const sent = RpcSerialization.ndjson.makeUnsafe();
	const received = RpcSerialization.ndjson.makeUnsafe();
	const listeners = new Map<Listener, Listener>();
	function passes(listener: Listener, message: unknown) {
		const resume = Effect.sync(() => listener({ data: received.encode(message), type: "message" }));
		const isKept = isReply(message) && Effect.runSync(keeps(`${name}:${message.requestId}`, { resume, streamed: message._tag === "Chunk" }));
		if (!isKept) {
			Effect.runSync(resume);
		}
	}
	function hearing(listener: Listener): Listener {
		return (event) => {
			for (const message of received.decode(frameOf(event.data))) {
				passes(listener, message);
			}
		};
	}
	const held: Partial<WebSocketLike> = {
		addEventListener: (type, listener, options) => {
			const told = type === "message" ? hearing(listener) : listener;
			listeners.set(listener, told);
			socket.addEventListener(type, told, options);
		},
		removeEventListener: (type, listener) => socket.removeEventListener(type, listeners.get(listener) ?? listener),
		send: (data, ...rest) => {
			for (const call of sent.decode(data).filter(isCall)) {
				asked(`${name}:${call.id}`, call.tag);
			}
			socket.send(data, ...rest);
		},
	};
	return new Proxy(socket, {
		get: (target, key) => {
			const own: unknown = Reflect.get(held, key) ?? Reflect.get(target, key);
			return typeof own === "function" && !Reflect.has(held, key) ? own.bind(target) : own;
		},
		set: (target, key, value) => Reflect.set(target, key, value),
	});
}
