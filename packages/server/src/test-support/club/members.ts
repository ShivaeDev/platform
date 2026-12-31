import { Effect, Layer, Redacted, Schema } from "effect";
import { Model } from "effect/schema";
import { Migrator, SqlClient } from "effect/sql";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import { anyone } from "@shivaedev/sql/anyone.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { encrypted } from "@shivaedev/sql/encrypted.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";
import { serverOnly } from "@shivaedev/sql/serverOnly.ts";
import type { AppModule } from "#AppModule.ts";
import { print } from "#test/club/printing.ts";

const id = Model.Field({ json: Schema.Number, select: Schema.Number, update: Schema.Number });

// Only this model says which fields are private; no operation and no job repeats it.
class Member extends Model.Class<Member>("ClubMember")({
	address: Schema.String.annotate({ sensitive: true }),
	card: encrypted(Schema.String),
	id,
	name: Schema.String,
	passcode: serverOnly(Schema.String),
	userId: owner(Schema.String),
}) {}

class Room extends Model.Class<Room>("ClubRoom")({ id, name: Schema.String }) {}

const Members = defineRepository({
	id: "@shivaedev/server/test/club/Members",
	initialize: makeRepository(Member, { idColumn: "id", tableName: "members" }),
});
const Rooms = defineRepository({ id: "@shivaedev/server/test/club/Rooms", initialize: makeRepository(Room, { tableName: "rooms" }) });

const storedMember = Effect.fnUntraced(function* (memberId: number) {
	const found = yield* (yield* Members).findOne({ where: { id: memberId, userId: anyone } });
	return yield* Effect.orDie(Effect.fromOption(found));
});

function shown({ address, id: memberId, name }: Member) {
	return { address, id: memberId, name };
}

const Join = command("join", {
	invalidates: () => [],
	payload: { address: Schema.String, card: Schema.String, name: Schema.String },
	*run({ address, card, name }) {
		const member = Member.insert.make({ address, card: Redacted.make(card), name, passcode: Redacted.make(`${name}-passcode`), userId: name });
		return shown(yield* (yield* Members).insert(member));
	},
});

const Show = query("show", {
	payload: { id: Schema.Number },
	*run(asked) {
		const stored = yield* storedMember(asked.id);
		yield* Effect.annotateCurrentSpan("member", shown(stored));
		yield* Effect.logInfo("member shown", { ...shown(stored), passcode: Redacted.value(stored.passcode) });
		return shown(stored);
	},
});

const Audit = command("audit", {
	invalidates: () => [],
	payload: { id: Schema.Number },
	*run(asked) {
		return yield* Effect.die({ member: shown(yield* storedMember(asked.id)) });
	},
});

class RentOwed extends Schema.TaggedError<RentOwed>()("RentOwed", { address: Schema.String, name: Schema.String }) {}

const Leave = command("leave", {
	invalidates: () => [],
	payload: { id: Schema.Number },
	*run(asked) {
		return yield* new RentOwed(yield* storedMember(asked.id));
	},
});

const Card = query("card", {
	payload: { id: Schema.Number },
	*run(asked) {
		return Redacted.value((yield* storedMember(asked.id)).card);
	},
});

const Owned = query("owned", {
	payload: {},
	*run() {
		const owned: readonly string[] = (yield* (yield* RepositoryModels).owned).map(({ owner: { column }, table }) => `${table}.${column}`);
		return owned;
	},
});

const MemberWire = Schema.Struct({ address: Schema.String, id: Schema.Number, name: Schema.String });

export const Membership = defineModule({
	middleware: MaybeAuthenticated,
	name: "members",
	operations: [Audit, Card, Join, Leave, Owned, Show],
	wire: {
		audit: { rejections: {}, success: Schema.Never },
		card: { rejections: {}, success: Schema.String },
		join: { rejections: {}, success: MemberWire },
		leave: { rejections: { RentOwed }, success: Schema.Never },
		owned: { rejections: {}, success: Schema.Array(Schema.String) },
		show: { rejections: {}, success: MemberWire },
	},
});

const job = { queue: { retryLimit: 0 }, schema: Schema.Struct({ id: Schema.Number }) };
export const PrintCard = defineQueue({ ...job, name: "members.card" });
export const AuditMember = defineQueue({ ...job, name: "members.audit" });
export const ChargeMember = defineQueue({ ...job, name: "members.charge" });

export const membersModule = {
	jobs: [
		PrintCard.handle(
			Effect.fnUntraced(function* (asked) {
				const member = shown(yield* storedMember(asked.id));
				yield* Effect.annotateCurrentSpan("member", member);
				yield* Effect.logInfo("member card printed", member);
				yield* print(member.address);
			}),
		),
		AuditMember.handle((asked) =>
			storedMember(asked.id).pipe(
				Effect.flatMap((member) => Effect.die({ member: shown(member) })),
				Effect.tapCause((cause) => Effect.logError("member audit failed", cause)),
				Effect.withErrorReporting,
			),
		),
		// The bank's reference is in no model, so the app has to list its name.
		ChargeMember.handle((asked) => Effect.fail({ _tag: "ChargeDeclined", customerReference: `cus_${asked.id}`, id: asked.id })),
	],
	migrations: {
		loader: Migrator.fromRecord({
			"002_members": SqlClient.SqlClient.use(
				(sql) => sql`create table members (
					id serial primary key, name text not null, address text not null, card bytea not null, passcode text not null, user_id text not null
				)`,
			),
		}),
	},
	module: Membership,
	services: Members.layer.pipe(Layer.merge(Rooms.layer)),
} satisfies AppModule;
