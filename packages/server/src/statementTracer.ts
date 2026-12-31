import { Cause, Effect, Exit, Layer, Predicate, Tracer } from "effect";
import { isSqlError } from "effect/sql/SqlError";
import { sqlStatements } from "#sqlStatements.ts";

const LONGEST_STATEMENT = 500;
const named = new WeakSet<Error>();

function refusalsIn(cause: Cause.Cause<unknown>) {
	return cause.reasons
		.filter(Cause.isFailReason)
		.map(({ error }) => (isSqlError(error) ? error.reason.cause : undefined))
		.filter(Predicate.isError);
}

function nameStatement(statement: string, refusal: Error) {
	// A connection that ended gives every query that comes after it the same error.
	if (named.has(refusal)) {
		return;
	}
	named.add(refusal);
	const { message, stack = message } = refusal;
	const hint = Predicate.hasProperty(refusal, "hint") && Predicate.isString(refusal.hint) ? `\n${refusal.hint}` : "";
	refusal.message = `${message}${hint}\nin: ${statement.slice(0, LONGEST_STATEMENT)}`;
	refusal.stack = stack.replace(message, () => refusal.message);
}

function namingItsStatement(span: Tracer.Span, count: () => void) {
	const end = span.end.bind(span);
	return Object.assign(span, {
		end: (time: bigint, exit: Exit.Exit<unknown, unknown>) => {
			const statement = span.attributes.get("db.query.text");
			if (Predicate.isString(statement)) {
				count();
			}
			for (const refusal of Predicate.isString(statement) && Exit.isFailure(exit) ? refusalsIn(exit.cause) : []) {
				nameStatement(String(statement), refusal);
			}
			end(time, exit);
		},
	});
}

// PostgreSQL says what is wrong with a query but not which one, and only the query's span knows its text, in which a value is a number such as $1.
// A process that exports no traces has these spans too, and an exporter masks a copy of each failure, so this one goes around it.
export const statementTracer = Layer.effect(
	Tracer.Tracer,
	Effect.gen(function* () {
		const tracer = yield* Tracer.Tracer;
		const services = yield* Effect.context<never>();
		function count() {
			sqlStatements.updateUnsafe(1, services);
		}
		return Tracer.make({ ...tracer, span: (options) => namingItsStatement(tracer.span(options), count) });
	}),
);
