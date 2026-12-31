import { Context, Effect, Layer, Schema } from "effect";
import { Migrator, SqlClient } from "effect/sql";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { defineQueue } from "@shivaedev/jobs/server/definition.ts";
import type { AppModule } from "#AppModule.ts";

// The app may replace the printer; everything else reaches it through the press.
export class Printer extends Context.Service<Printer, (text: string) => string>()("@shivaedev/server/test/club/Printer") {}
export class Press extends Context.Service<Press, (text: string) => string>()("@shivaedev/server/test/club/Press") {}

export const print = Effect.fnUntraced(function* (text: string) {
	const press = yield* Press;
	const sql = yield* SqlClient.SqlClient;
	yield* Effect.orDie(sql`insert into prints (text) values (${press(text)})`);
});

export const PrintPoster = defineQueue({ name: "printing.poster", schema: Schema.Struct({ text: Schema.String }) });

const Preview = query("preview", {
	payload: { text: Schema.String },
	readPolicy: () => Effect.succeed(true),
	*run({ text }) {
		return (yield* Press)(text);
	},
});

export const Printing = defineModule({
	middleware: MaybeAuthenticated,
	name: "printing",
	operations: [Preview],
	wire: { preview: { rejections: {}, success: Schema.String } },
});

export const printingModule = {
	jobs: [PrintPoster.handle(({ text }) => print(text))],
	migrations: { loader: Migrator.fromRecord({ "001_prints": SqlClient.SqlClient.use((sql) => sql`create table prints (text text not null)`) }) },
	module: Printing,
	ports: Layer.succeed(Printer, (text) => `Printed: ${text}`),
	services: Layer.effect(Press, Printer),
} satisfies AppModule;
