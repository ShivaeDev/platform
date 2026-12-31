import { Effect, Schema } from "effect";
import { db } from "#test/uses/db.ts";
import { host } from "#test/uses/host/host.ts";
import { own } from "#test/uses/host/own.ts";
import { type ChangesetNotOpen, EditedMeanwhile } from "#test/uses/host/refusals.ts";
import { Sound } from "#test/uses/records.ts";

const { command, query } = host;

export const content = {
	changesets: {
		create: command("changesets.create", { description: Schema.NullOr(Schema.String) }, () => {
			const made = { id: `c${db.changesets.length + 1}`, open: true, title: "New changeset" };
			db.changesets = [...db.changesets, made];
			return made;
		}),
		deleteEntry: command("changesets.deleteEntry", { changesetId: Schema.String, slug: Schema.String }, () => null, own<ChangesetNotOpen>()),
		list: query("changesets.list", (_: undefined) => db.changesets),
		recent: query("changesets.recent", ({ after }: { readonly after?: number }) => {
			const start = after ?? 0;
			return { items: db.changes.slice(start, start + 20), next: start + 20 < db.changes.length ? start + 20 : null };
		}),
	},
	descriptors: {
		current: query("descriptors.current", (_: { readonly slug: string }) => db.entry),
		update: {
			name: "descriptors.update",
			run: (input: { readonly basedOn: number; readonly text: string }) =>
				Effect.flatMap(
					command("descriptors.update", { basedOn: Schema.Int, text: Schema.String }, ({ basedOn, text }) => {
						if (basedOn !== db.entry.version) {
							return new EditedMeanwhile({ current: db.entry });
						}
						db.entry = { by: "Ada", text, version: basedOn + 1 };
						return db.entry;
					}).run(input),
					(answer) => (answer instanceof EditedMeanwhile ? Effect.fail(answer) : Effect.succeed(answer)),
				),
		},
	},
	sound: {
		current: query("sound.current", (_: undefined) => db.sound),
		set: command("sound.set", { picked: Sound }, ({ picked }) => {
			db.sound = picked;
			return null;
		}),
	},
};
