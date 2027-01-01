import { Effect, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import { Generated } from "#test/Generated.ts";
import { makeRepository } from "#test/makeRepository.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Document extends Model.Class<Document>("Document")({
	id: Generated,
	name: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
	version: Generated,
}) {}

const page = { id: Schema.NumberFromString, name: Schema.String, ownerId: Schema.NumberFromString };

export class Page extends Model.Class<Page>("Page")({ ...page, version: Generated }) {}

const Doubled = Schema.Number.pipe(
	Schema.decodeTo(Schema.Number, {
		decode: SchemaGetter.transform((value) => value * 2),
		encode: SchemaGetter.transform((value) => value / 2),
	}),
);

class DoubledPage extends Model.Class<DoubledPage>("DoubledPage")({
	...page,
	version: Model.Field({ json: Doubled, select: Doubled, update: Doubled }),
}) {}

const Count = Schema.Literals([0, 1, 2]);
class ChosenPage extends Model.Class<ChosenPage>("ChosenPage")({ ...page, version: Model.Field({ json: Count, select: Count, update: Count }) }) {}

const pages = { idColumn: ["id", "ownerId"], table: "pages" } as const;

export const PAGES = `create table pages (id text primary key, "ownerId" text not null, name text not null, "version" integer not null)`;

export const pagesOfOwners = makeRepository(Page, { ...pages, conflictColumns: ["id"] });

export const documents = sqlStory({
	name: "versioned documents",
	repositories: Effect.all({
		chosenPages: makeRepository(ChosenPage, pages),
		documents: makeRepository(Document, { table: "documents" }),
		doubledPages: makeRepository(DoubledPage, pages),
		pages: pagesOfOwners,
	}),
	tables: `create table documents (id integer generated always as identity primary key, name text not null unique,
		"version" integer not null, "updatedAt" timestamptz not null);
		${PAGES}`,
	verbs: {},
});

export const draftSaved = documents.trait("rows", "document 1, Draft, is at version 0", ({ repositories }) =>
	repositories.documents.insertVoid({ name: "Draft" }),
);

export const pageOfBob = documents.trait("rows", "page 1 of owner 2, Draft, is at version 0", ({ repositories }) =>
	repositories.pages.insertVoid({ id: 1, name: "Draft", ownerId: 2 }),
);
