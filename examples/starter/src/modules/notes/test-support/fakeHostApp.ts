import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { type ClientApp, type ClientAppOptions, clientApp } from "@shivaedev/react/client/app.ts";
import { type ClientModule, clientModule } from "@shivaedev/react/client/module.ts";
import { accountModule } from "#client/accountModule.tsx";
import { Notes } from "#generated/modules/notes/Notes.ts";
import { notesModule } from "#modules/notes/client/module.tsx";

export type NotesBinding = ContractClient<typeof Notes>;

// The kit names the notes contract as a module of its own, so it holds the very binding the notes screens read.
export function fakeHostApp(options: ClientAppOptions, record: (notes: NotesBinding) => void, modules: readonly ClientModule[] = []): ClientApp {
	const observer = clientModule({ notes: Notes }, ({ notes }) => {
		record(notes);
		return {};
	});
	return clientApp([accountModule, ...modules, notesModule, observer], options);
}
