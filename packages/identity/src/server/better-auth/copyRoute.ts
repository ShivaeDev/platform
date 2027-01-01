import { DateTime, Effect, Option, Stream } from "effect";
import { Digest } from "effect/crypto";
import { HttpRouter, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { SqlClient } from "effect/sql";
import { rowText } from "@shivaedev/sql/rowText.ts";
import { ownedRows } from "#server/account-data/ownedRows.ts";
import { AUTH_SCHEMA, accountData } from "#server/better-auth/accountData.ts";
import { COPY_PATH, redeemCopyLink } from "#server/better-auth/copyLinks.ts";
import type { AuthSchemaDeclaration } from "#server/better-auth/define.ts";
import { profileExport } from "#server/better-auth/profileExport.ts";
import { tables } from "#server/better-auth/tables.ts";

const NEVER_STORED = { "cache-control": "no-store" };

type OwnedRows = Effect.Success<ReturnType<typeof ownedRows>>;

function tableText({ rows, table }: OwnedRows[number], index: number) {
	const lines = rows.pipe(
		Stream.zipWithIndex,
		Stream.map(([row, line]) => `${line === 0 ? "" : ","}\n${rowText(row)}`),
	);
	return Stream.make(`${index === 0 ? "" : ","}\n{"table":${JSON.stringify(table)},"rows":[`).pipe(
		Stream.concat(lines),
		Stream.concat(Stream.make("]}")),
	);
}

function copyText(exportedAt: string, account: unknown, owned: OwnedRows) {
	const start = `{"exportedAt":${JSON.stringify(exportedAt)},\n"account":${JSON.stringify(account)},\n"owned":[`;
	return Stream.make(start).pipe(
		Stream.concat(Stream.flatMap(Stream.fromIterable(owned.map(tableText)), (table) => table)),
		Stream.concat(Stream.make("\n]}\n")),
	);
}

// The link is the proof, so the route asks for no session and no origin.
export function copyRoute(auth: Pick<AuthSchemaDeclaration, "options">, sql: SqlClient.SqlClient) {
	const { covered } = accountData(auth);
	const readProfile = profileExport(auth.options, AUTH_SCHEMA);
	const names = tables(auth.options);
	const answer = Effect.gen(function* () {
		const { params } = yield* HttpRouter.RouteContext;
		const userId = yield* redeemCopyLink(names, params.token ?? "");
		if (Option.isNone(userId)) {
			return HttpServerResponse.text("This download link has expired or was already used. Go back to your account and start the download again.", {
				headers: NEVER_STORED,
				status: HttpStatus.fromLiteral("NotFound"),
			});
		}
		const exportedAt = DateTime.formatIso(yield* DateTime.now);
		yield* covered;
		const text = copyText(exportedAt, yield* readProfile(userId.value), yield* ownedRows(userId.value));
		return HttpServerResponse.stream(Stream.encodeText(text), {
			contentType: "application/json",
			headers: { ...NEVER_STORED, "content-disposition": `attachment; filename="my-data-${exportedAt.slice(0, 10)}.json"` },
		});
	}).pipe(Effect.orDie, Effect.provideService(SqlClient.SqlClient, sql));
	return HttpRouter.use((router) =>
		Effect.flatMap(Digest.Digest, (digest) =>
			router.add("GET", `${COPY_PATH}/:token`, Effect.provideService(answer, Digest.Digest, digest), { redactedParams: ["token"] }),
		),
	);
}
