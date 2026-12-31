import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Notes } from "#test/notes/Notes.ts";

export interface NotesApi {
	readonly notes: ContractClient<typeof Notes>;
}
