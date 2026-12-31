import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { Notes } from "#generated/modules/notes/Notes.ts";

export type NotesClient = ContractClient<typeof Notes>;
