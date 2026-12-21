import { connect } from "node:net";

// fetch normalises every request target, so a target only a raw socket can send, such as `http://%zz/x`, is written by hand.
export function rawTarget(baseUrl: string, target: string) {
	const { hostname, port } = new URL(baseUrl);
	return new Promise<string>((resolve, reject) => {
		const socket = connect({ host: hostname, port: Number(port) }, () => {
			socket.write(`GET ${target} HTTP/1.1\r\nHost: ${hostname}:${port}\r\nConnection: close\r\n\r\n`);
		});
		let received = "";
		socket.setEncoding("utf8");
		socket.on("data", (chunk: string) => {
			received += chunk;
		});
		socket.on("end", () => resolve(received.split("\r\n", 1)[0] ?? ""));
		socket.on("error", reject);
	});
}
