import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem, Layer, Path, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { Migrator, SqlClient } from "effect/sql";
import { Account } from "@shivaedev/identity/Account.ts";
import { SessionUser } from "@shivaedev/identity/identity.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { linkPreview } from "@shivaedev/server/linkPreview.ts";
import { readSql } from "@shivaedev/sql/readSql.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { PhotoId } from "#PhotoId.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { photoRoutes } from "#server/photoRoutes.ts";
import { photos } from "#server/photos.ts";
import { photosMigration } from "#server/photosMigration.ts";
import { appAuth } from "#test/appAuth.ts";
import { Diary } from "#test/Diary.ts";
import { StoredEntries } from "#test/StoredEntries.ts";

const builtApp = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const root = yield* fs.makeTempDirectoryScoped();
	yield* fs.writeFileString((yield* Path.Path).join(root, "index.html"), "<head></head>the app");
	return { root };
}).pipe(Effect.provide(NodeServices.layer));

const Pictured = Schema.Struct({ photoId: PhotoId });

// It names the photo of every entry, so only the photo's own address keeps a chat from one that is not for everybody.
const entryPreview = linkPreview(
	"/entries/:title",
	Effect.gen(function* () {
		const { title } = yield* HttpRouter.schemaPathParams(Schema.Struct({ title: Schema.String }));
		const [entry] = yield* readSql(Pictured)`select photo_id from entry_photos where title = ${title}`;
		return { picture: `${PHOTOS_PATH}/${entry?.photoId}`, title };
	}),
);

const diaryTables = Effect.gen(function* () {
	const sql = (yield* SqlClient.SqlClient).withoutTransforms();
	yield* sql`create table entries (
		title text primary key,
		writer text not null references "user" (id) on delete cascade,
		shown_to text references "user" (id) on delete set null,
		published boolean not null
	)`;
	yield* sql`create table entry_photos (
		title text not null references entries (title) on delete cascade,
		photo_id uuid not null references photos (id) on delete cascade
	)`;
	yield* sql`create index on entries (writer)`;
	yield* sql`create index on entry_photos (title)`;
	yield* sql`create index on entry_photos (photo_id)`;
});

// Everybody who is signed in sees every photo of an entry.
const membersPhotos = photoRoutes(() => Effect.succeed(true));

const Shown = Schema.Struct({ title: Schema.String });

const shownPhotos = photoRoutes(
	Effect.fnUntraced(function* ({ id }) {
		const reader = yield* SessionUser;
		const shown = yield* readSql(Shown)`select title from entry_photos join entries using (title)
			where photo_id = ${id} and shown_to = ${reader.id}`;
		return shown.length > 0;
	}),
	{
		forEverybody: Effect.fnUntraced(function* ({ id }) {
			const published = yield* readSql(Shown)`select title from entry_photos join entries using (title) where photo_id = ${id} and published`;
			return published.length > 0;
		}),
	},
);

export const app = {
	auth: appAuth,
	database: {},
	jobs: { runIn: "web" as const },
	modules: appModules([
		{
			migrations: {
				loader: Migrator.fromRecord({
					"0001_accounts": Effect.scoped(migrateBetterAuth(appAuth)),
					"0002_photos": photosMigration(appAuth),
					"0003_diary": diaryTables,
				}),
			},
			module: Diary,
			services: StoredEntries.layer,
		},
		photos(),
		{ module: Account },
	]),
};

export const startHost = Effect.fnUntraced(function* (visitors: boolean) {
	const assets = yield* builtApp;
	const web = Effect.map(betterAuthMount(appAuth), ({ routes, sessions }) => ({
		assets,
		routes: Layer.mergeAll(routes, visitors ? shownPhotos : membersPhotos, entryPreview),
		sessions,
	}));
	return yield* startedHost(app, web);
});
