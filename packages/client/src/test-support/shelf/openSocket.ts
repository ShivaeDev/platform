import { Layer } from "effect";
import * as Socket from "effect/socket/Socket";

// A connection that opens and on which nobody answers, for what an app does with the connection itself.
class SilentSocket extends EventTarget {
	readyState = 0;
	constructor() {
		super();
		queueMicrotask(() => {
			this.readyState = 1;
			this.dispatchEvent(new Event("open"));
		});
	}
	close() {
		this.readyState = 3;
		queueMicrotask(() => this.dispatchEvent(new CloseEvent("close", { code: 1000 })));
	}
	send() {
		return undefined;
	}
}

export const openSocket = Layer.succeed(Socket.WebSocketConstructor, () => new SilentSocket());
