import { Effect, Schema, SchemaGetter } from "effect";
import { Model } from "effect/schema";
import { makeRepository } from "#repository.ts";
import { Generated } from "#test/Generated.ts";
import { sqlStory } from "#test/sqlStory.ts";

class Document extends Model.Class<Document>("Document")({
	id: Generated,
	lockVersion: Generated,
	name: Schema.String,
	updatedAt: Model.DateTimeUpdateFromDate,
}) {}

const page = { id: Schema.NumberFromString, name: Schema.String, ownerId: Schema.NumberFromString };

export class Page extends Model.Class<Page>("Page")({ ...page, lockVersion: Generated }) {}

const Doubled = Schema.Number.pipe(
	Schema.decodeTo(Schema.Number, {
		decode: SchemaGetter.transform((value) => value * 2),
		encode: SchemaGetter.transform((value) => value / 2),
	}),
);

class DoubledPage extends Model.Class<DoubledPage>("DoubledPage")({
	...page,
	lockVersion: Model.Field({ json: Doubled, select: Doubled, update: Doubled }),
}) {}

const pages = { idColumn: ["id", "ownerId"], tableName: "pages", versionColumn: "lockVersion" } as const;

export const PAGES = `create table pages (id text primary key, "ownerId" text not null, name text not null, "lockVersion" integer not null)`;

export const pagesOfOwners = makeRepository(Page, { ...pages, conflictColumns: ["id"] });

export const documents = sqlStory({
	name: "versioned documents",
	repositories: Effect.all({
		documents: makeRepository(Document, { tableName: "documents", versionColumn: "lockVersion" }),
		doubledPages: makeRepository(DoubledPage, pages),
		pages: pagesOfOwners,
	}),
	tables: `create table documents (id integer generated always as identity primary key, name text not null unique,
		"lockVersion" integer not null, "updatedAt" timestamptz not null);
		${PAGES}`,
	verbs: {},
});

export const draftSaved = documents.trait("rows", "document 1, Draft, is at version 0", ({ repositories }) =>
	repositories.documents.insertVoid({ name: "Draft" }),
);

export const pageOfBob = documents.trait("rows", "page 1 of owner 2, Draft, is at version 0", ({ repositories }) =>
	repositories.pages.insertVoid({ id: 1, name: "Draft", ownerId: 2 }),
);
