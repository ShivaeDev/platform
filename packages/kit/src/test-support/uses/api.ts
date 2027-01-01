import { Deferred, Effect, Schema } from "effect";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { Recorded } from "#Recorded.ts";

// Stand-ins for the commands of the apps' contracts. A command is `{ name, payload, run }`, and `run(input)` is an Effect.
export class Refused extends Schema.TaggedError<Refused>()("Refused", { message: Schema.String }) {}

export const calls: (readonly [command: string, input: unknown])[] = [];
export const server: { fails: boolean; holds: Deferred.Deferred<void> | undefined } = { fails: false, holds: undefined };

function command<F extends Schema.Struct.Fields, A>(name: string, fields: F, answer: (input: Schema.Struct.Type<F>) => A) {
	return {
		name,
		payload: Schema.Struct(fields),
		run: (input: Schema.Struct.Type<F>): Effect.Effect<A> =>
			Effect.gen(function* () {
				calls.push([name, input]);
				if (server.holds !== undefined) {
					yield* Deferred.await(server.holds);
				}
				return server.fails ? yield* Effect.die("The server is away") : answer(input);
			}),
	};
}

const Id = { id: Schema.String };
const NewId = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
const Name = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(40));

const PlanCode = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(20_000));
const plansImport = command("plans.import", { code: PlanCode }, () => ({ encounters: 0, plans: 2 }));

export const api = {
	assistant: {
		allow: command("assistant.allow", {}, () => null),
		disallow: command("assistant.disallow", {}, () => null),
		transcribe: command("assistant.transcribe", Recorded.fields, () => ({ text: "Two eggs" })),
	},
	calendar: { unblock: command("calendar.unblock", Id, () => null) },
	changesets: {
		create: command("changesets.create", {}, () => ({ id: "new", title: "New changeset" })),
		discard: command("changesets.discard", Id, () => null),
	},
	descriptors: { reorder: command("descriptors.reorder", { slugs: Schema.Array(Schema.String) }, () => null) },
	household: {
		create: command("household.create", { id: NewId, name: Name }, ({ name }) => ({ name })),
		leave: command("household.leave", Id, () => null),
		rename: command("household.rename", { ...Id, name: Name }, ({ name }) => ({ name })),
	},
	phones: {
		choose: command("phones.choose", { kind: Schema.String, sound: Schema.Literals(["sound", "silent", "off"]) }, () => null),
	},
	plans: {
		import: {
			...plansImport,
			run: (input: { readonly code: string }) =>
				input.code.startsWith("MNDRPLAN1:")
					? plansImport.run(input)
					: Effect.fail(new BadRequest({ field: "code", message: "This is not a plan code." })),
		},
		sort: command("plans.sort", { steps: Schema.Array(Schema.Struct(Id)) }, () => null),
	},
	queue: {
		add: command("queue.add", { ...Id, count: Schema.Int }, () => null),
		clear: command("queue.clear", {}, () => null),
		remove: command("queue.remove", Id, () => null),
	},
	settings: { timeZone: command("settings.timeZone", { zone: Schema.String }, () => null) },
	spaces: { leave: command("spaces.leave", Id, () => null) },
	verdicts: {
		rate: command(
			"verdicts.rate",
			{
				itemId: Schema.String,
				note: Schema.String.check(Schema.isMaxLength(500)),
				stars: Schema.Literals([1, 2, 3, 4, 5]),
			},
			() => null,
		),
	},
};
