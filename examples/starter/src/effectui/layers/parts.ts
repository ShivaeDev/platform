import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { HtmlLocator } from "effect/ui/html/testing";
import { noteEdit, noteQuery } from "#effectui/NotePage.ts";
import { noteCreate } from "#effectui/NotesPage.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

const { notes } = makeClient({ notes: Notes }).api;
export const { CreateNote, NoteCreate } = noteCreate(notes);
export const { DeleteNote, NoteEditor, SaveNote } = noteEdit(notes, noteQuery(notes).refresh);
export const title = HtmlLocator.role("textbox", { name: "New note" });
export const add = HtmlLocator.role("button", { name: "Add note" });
