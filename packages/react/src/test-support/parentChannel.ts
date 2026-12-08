import { Socket } from "node:net";
import { createInterface } from "node:readline";

// A child started with a channel talks with its parent over descriptor 3, one JSON message per line.
export function parentChannel() {
	const socket = new Socket({ fd: 3, readable: true, writable: true });
	return {
		// The child exits once the channel is gone, as it did when it disconnected from IPC.
		close: () =>
			new Promise<void>((resolve) => {
				socket.end(() => {
					socket.destroy();
					resolve();
				});
			}),
		onLine: (receive: (line: string) => void) => {
			createInterface({ input: socket }).on("line", receive);
		},
		send: (message: unknown) => {
			socket.write(`${JSON.stringify(message)}\n`);
		},
	};
}
