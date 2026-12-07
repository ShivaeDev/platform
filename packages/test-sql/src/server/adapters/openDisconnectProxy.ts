import { createConnection, createServer, type Socket } from "node:net";
import { Effect, Latch } from "effect";
import { notificationFilter } from "#server/adapters/notificationFilter.ts";
import type { DisconnectProxyOptions } from "#server/disconnectProxy.ts";

export function openDisconnectProxy(destination: string, options: DisconnectProxyOptions) {
	return Effect.promise(() => listen(destination, options));
}

async function listen(destination: string, options: DisconnectProxyOptions) {
	const target = new URL(destination);
	const address = {
		host: target.searchParams.get("host") || target.hostname,
		port: Number(target.searchParams.get("port") || target.port || 5432),
	};
	const sockets = new Set<Socket>();
	const clients = new Set<Socket>();
	const pending = new Set<Socket>();
	const disconnecting = Latch.makeUnsafe(false);
	const allHeld = Latch.makeUnsafe(false);
	const dropped = Latch.makeUnsafe(false);
	let held = options.holdDisconnects === true;
	let reachable = true;
	let responsive = true;
	let upstreams = 0;
	function disconnect() {
		for (const socket of sockets) {
			socket.destroy();
		}
	}
	function release() {
		held = false;
		for (const socket of pending) {
			socket.end();
		}
	}
	const server = createServer({ allowHalfOpen: true }, (client) => {
		if (!reachable) {
			client.destroy();
			return;
		}
		const upstream = createConnection(address);
		clients.add(client);
		upstreams += 1;
		for (const socket of [client, upstream]) {
			sockets.add(socket);
			socket.on("close", () => sockets.delete(socket));
			socket.on("error", () => {
				client.destroy();
				upstream.destroy();
			});
		}
		client.pipe(upstream, { end: false });
		const incoming = options.dropNotifications === true ? upstream.pipe(notificationFilter(() => dropped.openUnsafe())) : upstream;
		incoming.pipe(client, { end: false });
		client.on("end", () => {
			clients.delete(client);
			upstream.end();
		});
		client.on("close", () => clients.delete(client));
		upstream.on("end", () => {
			pending.add(client);
			disconnecting.openUnsafe();
			if (pending.size === upstreams) {
				allHeld.openUnsafe();
			}
			if (!held) {
				client.end();
			}
		});
		if (!responsive) {
			client.pause();
			upstream.pause();
		}
	});
	await new Promise<void>((resolve, reject) => {
		server.once("error", reject);
		server.listen(0, "127.0.0.1", resolve);
	});
	const listening = server.address();
	if (listening === null || typeof listening === "string") {
		throw new Error("Expected a TCP listener");
	}
	target.searchParams.delete("host");
	target.searchParams.delete("port");
	target.hostname = "127.0.0.1";
	target.port = String(listening.port);
	if (options.dropNotifications === true) {
		target.searchParams.set("sslmode", "disable");
	}
	return {
		allHeld: allHeld.await,
		close: Effect.promise(() => {
			disconnect();
			return new Promise<void>((resolve) => {
				server.close(() => resolve());
			});
		}),
		disconnect,
		disconnecting: disconnecting.await,
		dropped: dropped.await,
		openClients: () => clients.size,
		release,
		setReachable: (value: boolean) => {
			reachable = value;
			if (!value) {
				disconnect();
			}
		},
		setResponsive: (value: boolean) => {
			responsive = value;
			for (const socket of sockets) {
				if (value) {
					socket.resume();
				} else {
					socket.pause();
				}
			}
		},
		url: target.toString(),
	};
}
