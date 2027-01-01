const SHOWN_CAUSES = 30;
const SHOWN_PLACES = 3;
const SHOWN_LENGTH = 220;

const SCRIPT_NAME = /^\. [\w:-]+: /u;
const OVERLOAD = "No overload matches this call.";
const LAST_OVERLOAD = "The last overload gave the following error.";
const ERROR = /^(?<file>[^\s(:]+)[(:](?<line>\d+)[^\s]*:? error (?<code>TS\d+): (?<message>.*)$/u;

const MISSING = new Set(["TS2305", "TS2307", "TS2614", "TS2724"]);

// While generate refuses a module its types are missing, and hundreds of places that use them fail as well. A broken kit fails in all its tests.
const FOLLOWS = /generated file is stale|\.(?:spec|test)\.tsx?:|#generated\/|\bunknown\b|\bnever\b|possibly '|implicitly has an 'any'/u;

interface TypeError {
	readonly code: string;
	readonly detail: readonly string[];
	readonly message: string;
	readonly place: string;
}

function errorsOf(output: string) {
	const errors: TypeError[] = [];
	const lines = output.split("\n").map((line) => line.replace(SCRIPT_NAME, ""));
	for (const [index, line] of lines.entries()) {
		const found = ERROR.exec(line)?.groups;
		if (found === undefined) {
			continue;
		}
		const rest = lines.slice(index + 1);
		const end = rest.findIndex((next) => !next.startsWith("  "));
		const detail = rest.slice(0, end === -1 ? undefined : end).filter((next) => !next.endsWith(LAST_OVERLOAD));
		const { code = "", file, line: at, message = "" } = found;
		errors.push({ code, detail, message: message === OVERLOAD ? (detail.at(-1)?.trim() ?? message) : message, place: `${file}:${at}` });
	}
	return errors;
}

// The same mistake in many files differs only in the types around it.
function causeOf({ code, message }: TypeError) {
	return `${code}: ${message.replace(/ (?:in|on|to|from) type '.*$/u, "")}`;
}

function weightOf([, errors]: readonly [string, readonly TypeError[]]) {
	if (errors.some(({ code }) => MISSING.has(code))) {
		return 0;
	}
	return errors.every((error) => FOLLOWS.test(`${error.place}: ${causeOf(error)}`)) ? 2 : 1;
}

function shown([, errors]: readonly [string, readonly TypeError[]]) {
	const [first] = errors;
	const places = [...new Set(errors.map(({ place }) => place))];
	const more = places.length > SHOWN_PLACES ? ` and ${places.length - SHOWN_PLACES} more places` : "";
	return [
		`${first?.code}: ${first?.message.slice(0, SHOWN_LENGTH)}`,
		...(first?.detail ?? [])
			.filter((line) => line.trim() !== first?.message)
			.slice(0, 1)
			.map((line) => line.slice(0, SHOWN_LENGTH)),
		`  at ${places.slice(0, SHOWN_PLACES).join(", ")}${more}`,
	].join("\n");
}

export function typeErrors(output: string) {
	const errors = [...new Map(errorsOf(output).map((error) => [`${error.place} ${error.code}`, error])).values()];
	if (errors.length === 0) {
		return output.trim();
	}
	const causes = [...Map.groupBy(errors, causeOf)]
		.map((found) => ({ cause: found, weight: weightOf(found) }))
		.sort((left, right) => left.weight - right.weight || right.cause[1].length - left.cause[1].length);
	const own = causes.filter(({ weight }) => weight < 2);
	const listed = (own.length === 0 ? causes : own).slice(0, SHOWN_CAUSES);
	const hidden = causes.length - listed.length;
	return [
		`Type errors (${errors.length}), from the likeliest cause to what follows from it:`,
		...listed.map(({ cause }) => shown(cause)),
		...(hidden > 0 ? [`Kinds of error left out because most follow from these: ${hidden}.`] : []),
	].join("\n");
}
