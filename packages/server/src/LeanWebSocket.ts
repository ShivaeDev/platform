import { WebSocket } from "@effect/platform-node/NodeWS";
import { Predicate } from "effect";
import { lineOf } from "#SocketLine.ts";

const GOING_AWAY = 1001;

interface Packing {
	_deflate: { readonly close: () => void } | null;
}

function isPacking(extension: unknown): extension is Packing {
	return Predicate.hasProperty(extension, "_deflate");
}

// ws keeps the compressor of a socket until it closes, about 200 KB for each open page. No message builds on the one before it here, so the
// compressor goes once everything is sent, and ws makes a new one when it needs it.
export class LeanWebSocket extends WebSocket {
	#unsent = 0;

	override send(data: Parameters<WebSocket["send"]>[0], ...rest: readonly unknown[]): void {
		const callback = rest.at(-1);
		this.#unsent += 1;
		super.send(data, Predicate.isObject(rest[0]) ? rest[0] : {}, (cause) => {
			this.#unsent -= 1;
			if (this.#unsent === 0) {
				this.#letCompressorGo();
			}
			if (Predicate.isFunction(callback)) {
				callback(cause);
			}
		});
	}

	override close(...goodbye: Parameters<WebSocket["close"]>): void {
		const socket: unknown = Reflect.get(this, "_socket");
		const line = goodbye[0] === GOING_AWAY && Predicate.isObject(socket) ? lineOf(socket) : undefined;
		if (line === undefined || line.commands === 0) {
			super.close(...goodbye);
		} else {
			line.goodbye = () => super.close(...goodbye);
		}
	}

	#letCompressorGo() {
		const extensions: unknown = Reflect.get(this, "_extensions");
		const packing = Predicate.isObject(extensions) ? extensions["permessage-deflate"] : undefined;
		if (isPacking(packing)) {
			packing._deflate?.close();
			packing._deflate = null;
		}
	}
}
