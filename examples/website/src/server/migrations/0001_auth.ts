import { Effect } from "effect";
import { SqlClient } from "effect/sql";

// The tables of Better Auth, the library that signs visitors in. @shivaedev/identity generated this SQL, including the last three statements, which
// give every user a role. It is one DO block because the database driver accepts only one statement per query. Platform's lint rule knows it by its
// tag.
export default Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql.unsafe(`do $auth_migration$
begin
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null, "isAnonymous" boolean, "role" text not null);

create table "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");
alter table "user" alter column "role" set default 'visitor';
update "user" set "role" = 'visitor' where "role" is null;
alter table "user" alter column "role" set not null;
end;
$auth_migration$;`);
});
