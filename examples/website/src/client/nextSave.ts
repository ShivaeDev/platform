import { A_LINE, type Pen as Model, sentOf } from "#client/pen.ts";
import { type Drawn, MOST_LINES } from "#modules/chalk/shapes.ts";

type Pen = typeof Model.Type;

// Everything that waits goes in one save, so quick strokes never queue up.
export function nextSave({ lines, sending }: Pen) {
	const waiting = lines
		.filter((each) => !each.finished && each.points.length >= A_LINE && (!each.down || each.points.length > (each.sentUpTo.at(-1) ?? 0)))
		.slice(0, MOST_LINES);
	if (sending !== null || waiting.length === 0) {
		return undefined;
	}
	return {
		lines: waiting.map(({ beganAt, colour, down, sentUpTo, id, part, points, strength, tool, x, y }): typeof Drawn.Type => ({
			beganAt,
			colour,
			done: !down,
			id,
			part,
			piece: points.slice(sentUpTo.at(-1) ?? 0),
			strength,
			tool,
			x,
			y,
		})),
		sending: waiting.map(({ down, key, points }) => ({ done: !down, end: points.length, key })),
	};
}

export function answered(pen: Pen, ids: readonly number[], arrived: readonly number[]): Pen {
	const { lines, sending } = pen;
	const kept = lines
		.filter((line, index) => index === lines.length - 1 || !line.finished || line.id === null || !arrived.includes(line.id))
		.map((line) => {
			const sent = sentOf(pen, line.key);
			const id = ids[sending?.findIndex(({ key }) => key === line.key) ?? -1];
			return sent === undefined || id === undefined ? line : { ...line, finished: sent.done, id, sentUpTo: [...line.sentUpTo, sent.end] };
		});
	return { ...pen, lines: kept, sending: null };
}

export function refused(pen: Pen): Pen {
	return { ...pen, lines: pen.lines.filter(({ key }) => sentOf(pen, key) === undefined), sending: null };
}

export function dried(pen: Pen): Pen {
	const kept = pen.lines.flatMap((line) => {
		const end = sentOf(pen, line.key)?.end ?? line.sentUpTo.at(-1) ?? 0;
		return end === 0 ? [] : [{ ...line, down: false, points: line.points.slice(0, end) }];
	});
	return { ...pen, isWarm: false, lines: kept };
}
