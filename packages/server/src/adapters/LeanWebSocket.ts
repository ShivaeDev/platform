import { constants, deflateRawSync, inflateRawSync } from "node:zlib";
import { WebSocket } from "@effect/platform-node/NodeWS";
import { Predicate } from "effect";
import { lineOf } from "#SocketLine.ts";

const GOING_AWAY = 1001;

const DEFLATE_END = Buffer.from([0x00, 0x00, 0xff, 0xff]);
const SHORT_MESSAGE_BYTES = 1024;
const UNPACK = { chunkSize: SHORT_MESSAGE_BYTES, finishFlush: constants.Z_SYNC_FLUSH, maxOutputLength: 64 * SHORT_MESSAGE_BYTES };

type Step<TData> = (data: TData, last: boolean, callback: (error: Error | null, result?: Buffer) => void) => void;

interface Packing {
	compress: Step<Buffer | string>;
	decompress: Step<Buffer>;
	readonly params: { readonly "server_max_window_bits"?: number };
}

function isPacking(extension: unknown): extension is Packing {
	return Predicate.hasProperty(extension, "compress") && Predicate.hasProperty(extension, "decompress");
}

function unpacked(data: Buffer) {
	try {
		return inflateRawSync(Buffer.concat([data, DEFLATE_END]), UNPACK);
	} catch {
		return undefined;
	}
}

// ws packs each message with a stream of its own, which costs more processor time than the packing, and keeps about 200 KB for each open page.
// No message builds on the one before it here, so each is packed at once and nothing is kept.
export class LeanWebSocket extends WebSocket {
	#isLean = false;

	override send(data: Parameters<WebSocket["send"]>[0], ...rest: readonly unknown[]): void {
		if (!this.#isLean) {
			this.#isLean = true;
			this.#packAtOnce();
		}
		const callback = rest.at(-1);
		super.send(data, Predicate.isObject(rest[0]) ? rest[0] : {}, (cause) => {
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

	#packAtOnce() {
		const extensions: unknown = Reflect.get(this, "_extensions");
		const packing = Predicate.isObject(extensions) ? extensions["permessage-deflate"] : undefined;
		if (isPacking(packing)) {
			const windowBits = packing.params.server_max_window_bits ?? constants.Z_DEFAULT_WINDOWBITS;
			packing.compress = (data, _last, callback) =>
				callback(null, deflateRawSync(data, { finishFlush: constants.Z_SYNC_FLUSH, windowBits }).subarray(0, -DEFLATE_END.length));
			const unpack = packing.decompress.bind(packing);
			let isInPieces = false;
			packing.decompress = (data, last, callback) => {
				const message = last && !isInPieces && data.length <= SHORT_MESSAGE_BYTES ? unpacked(data) : undefined;
				isInPieces = !last;
				if (message === undefined) {
					unpack(data, last, callback);
				} else {
					// Within this call the answer would start the reader of ws a second time.
					queueMicrotask(() => callback(null, message));
				}
			};
		}
	}
}
