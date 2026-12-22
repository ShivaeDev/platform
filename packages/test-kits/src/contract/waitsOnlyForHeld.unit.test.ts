import { expect, it } from "vitest";
import type { ClientActivityState } from "@shivaedev/contract/clientActivity.ts";
import { waitsOnlyForHeld } from "#contract/waitsOnlyForHeld.ts";

const idle: ClientActivityState = {
	catchUps: 0,
	commands: 0,
	connectionStatus: "live",
	firstSettled: true,
	initialQueries: 0,
	liveHints: 0,
	refreshingAtoms: 0,
	resumingQueries: 0,
	rpcCalls: 0,
	unreflectedCommands: 0,
};
const reply = { streamed: false };
const update = { streamed: true };
const command = { commands: 1, rpcCalls: 1, unreflectedCommands: 1 };

it.each([
	["a held command", [reply], command, true],
	["a held query", [reply], { refreshingAtoms: 1, rpcCalls: 1 }, true],
	["a held live update that a command and a query wait for", [update], { refreshingAtoms: 1, unreflectedCommands: 1 }, true],
	["nothing held", [], command, false],
	["a held live update, and a command without its answer", [update], command, false],
	["a held command, and a second one that the screen does not show yet", [reply], { ...command, unreflectedCommands: 2 }, false],
	["a held command, and a screen that catches up", [reply], { ...command, catchUps: 1 }, false],
	["a held command, and a query that loads", [reply], { ...command, initialQueries: 1 }, false],
])("%s", (_, held, work, only) => {
	expect(waitsOnlyForHeld({ ...idle, ...work }, held)).toBe(only);
});
