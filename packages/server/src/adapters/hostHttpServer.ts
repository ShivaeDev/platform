import { createServer, type IncomingMessage, type Server, ServerResponse } from "node:http";

// `close` drops only the connections that are idle at that moment. One that is still answering stays until its client leaves or its keep-alive ends, and the host waits for it.
export function hostHttpServer(): Server {
	class HostResponse<T extends IncomingMessage = IncomingMessage> extends ServerResponse<T> {
		constructor(request: T) {
			super(request);
			this.once("finish", () => {
				if (!server.listening) {
					request.socket.destroySoon();
				}
			});
		}
	}
	const server = createServer({ ServerResponse: HostResponse });
	return server;
}
