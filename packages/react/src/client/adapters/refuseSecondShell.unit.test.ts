import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { expect, it } from "vitest";
import { refuseSecondShell } from "#client/adapters/refuseSecondShell.ts";
import { Notes } from "#test/notes/Notes.ts";

const notes = { connect: () => ({}), contracts: { notes: Notes } };
const help = { connect: () => ({}), contracts: {} };
const shell = {
	loader: () => Promise.resolve(),
	matchQuery: () => ({ atom: Atom.make(AsyncResult.success("Alice's notes")) }),
	queryFailures: undefined,
	useQuery: () => undefined,
};

it("two modules that both declare the shell's data stop the app with an error that names them", () => {
	expect(() => refuseSecondShell([notes, help], [{ shell }, { shell }])).toThrow(
		"the module of notes and a module without contracts each declare the shell's data; an app's shell reads one query.",
	);
	expect(() => refuseSecondShell([notes, help], [{ shell }, {}])).not.toThrow();
});
