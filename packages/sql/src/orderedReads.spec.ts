import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { linesExist, queries, queryTables } from "#test/queries.ts";

queries.it(
	"rows come in the requested order before the limit cuts, and findOne gives the first of them or none",
	[queryTables("lines"), linesExist("Bread", "Apples", "Bread", "Apples")],
	function* ({ findLine, findLines }) {
		const orderBy = [
			{ direction: "asc", field: "name" },
			{ direction: "desc", field: "id" },
		] as const;

		yield* outcomes([
			["first three", () => findLines({ limit: 3, orderBy, select: ["id"] }), [{ id: 4 }, { id: 2 }, { id: 3 }]],
			["last name first", () => findLines({ limit: 1, orderBy: { direction: "desc", field: "name" }, select: ["name"] }), [{ name: "Bread" }]],
			["first bread", () => findLine({ orderBy, select: ["id"], where: { name: "Bread" } }), { some: { id: 3 } }],
			["first cheese", () => findLine({ orderBy, where: { name: "Cheese" } }), "none"],
		]);
	},
);
