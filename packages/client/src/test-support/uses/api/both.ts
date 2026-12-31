import { Schema } from "effect";
import { DECK, db } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";
import { Answer, type Item } from "#test/uses/records.ts";

const { command, query } = host;
const Id = { id: Schema.String };
const CATALOG: readonly Item[] = [
	{ id: "alien", title: "Alien" },
	{ id: "aliens", title: "Aliens" },
	{ id: "up", title: "Up" },
];

export const both = {
	hello: { guests: query("hello.guests", (_: undefined) => 2), join: command("hello.join", { code: Schema.String }, () => null) },
	items: {
		addFromCatalog: command("items.addFromCatalog", { catalogId: Schema.String, sayYes: Schema.Boolean }, ({ catalogId, sayYes }) => {
			const alreadyListed = db.added.has(catalogId);
			db.added.add(catalogId);
			return { alreadyListed, matched: sayYes && catalogId === "up", title: CATALOG.find(({ id }) => id === catalogId)?.title ?? "" };
		}),
		deck: query("items.deck", (_: { readonly genre: string | null }) => db.deck),
		markSeen: command("items.markSeen", { itemId: Schema.String }, () => null),
		newMatches: query("items.newMatches", (_: { readonly listId: string }) => db.matches),
		respond: command("items.respond", { itemId: Schema.String, value: Answer }, ({ itemId, value }) => {
			db.deck = db.deck.filter(({ id }) => id !== itemId);
			return { matched: value === "yes" && itemId === "heat" };
		}),
		search: query("items.search", ({ text }: { readonly text: string }) =>
			CATALOG.filter(({ title }) => title.toLowerCase().includes(text.toLowerCase())),
		),
		setProgress: command("items.setProgress", { itemId: Schema.String, state: Schema.Literals(["done", "none"]) }, () => {
			db.plan = null;
			return { progress: "done" as const };
		}),
		undoAnswer: command("items.undoAnswer", { itemId: Schema.String }, ({ itemId }) => {
			db.deck = [...DECK.filter(({ id }) => id === itemId), ...db.deck];
			return null;
		}),
	},
	shopping: {
		add: command("shopping.add", { name: Schema.String }, ({ name }) => {
			db.entries = [...db.entries, { addedBy: "Ada", id: `${name}-${db.entries.length}`, inBasket: false, name }];
			return null;
		}),
		again: query("shopping.again", (_: undefined) => ["Eggs", "Bread"]),
		list: query("shopping.list", (_: undefined) => db.entries),
		remove: command("shopping.remove", Id, ({ id }) => {
			db.entries = db.entries.filter((each) => each.id !== id);
			return null;
		}),
		tick: command("shopping.tick", { ...Id, inBasket: Schema.Boolean }, ({ id, inBasket }) => {
			db.entries = db.entries.map((each) => (each.id === id ? { ...each, inBasket } : each));
			return null;
		}),
	},
	tonight: {
		notYet: command("tonight.notYet", { decisionId: Schema.String }, () => {
			db.plan = null;
			return null;
		}),
		plan: query("tonight.plan", (_: undefined) => db.plan),
	},
};
