import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { packageTables } from "@shivaedev/sql/packageTables.ts";

export const pushTables = packageTables({
	create: Effect.gen(function* () {
		const sql = (yield* SqlClient.SqlClient).withoutTransforms();
		yield* sql`create table if not exists push_devices (
			token text primary key,
			owner text not null,
			platform text not null check (platform in ('ios', 'android')),
			apns text check (apns in ('development', 'production')),
			key text not null,
			check ((platform = 'ios') = (apns is not null))
		)`;
		yield* sql`alter table push_devices add column if not exists starts text`;
		yield* sql`alter table push_devices add column if not exists session text`;
		yield* sql`create index if not exists push_devices_owner on push_devices (owner)`;
		yield* sql`create table if not exists push_answers (
			id text primary key,
			owner text not null,
			data text not null,
			expires_at timestamptz not null,
			used_at timestamptz
		)`;
		yield* sql`alter table push_answers add column if not exists kind text`;
		yield* sql`alter table push_answers add column if not exists key text`;
		yield* sql`create index if not exists push_answers_owner_expiry on push_answers (owner, expires_at)`;
		yield* sql`create table if not exists push_choices (
			owner text not null,
			kind text not null,
			wanted boolean not null,
			primary key (owner, kind)
		)`;
		yield* sql`alter table push_choices add column if not exists silent boolean not null default false`;
		yield* sql`create table if not exists push_standing (
			id text primary key,
			owner text not null,
			kind text not null,
			apns text not null check (apns in ('development', 'production')),
			channel text,
			withdrawn boolean not null default false
		)`;
		yield* sql`alter table push_standing add column if not exists token text`;
		yield* sql`alter table push_standing add column if not exists sealed text`;
		yield* sql`alter table push_standing add column if not exists key text not null default ''`;
		yield* sql`alter table push_standing alter column apns drop not null`;
		yield* sql`create index if not exists push_standing_owner_kind on push_standing (owner, kind)`;
	}),
	lastTable: "push_standing",
	name: "push",
});
