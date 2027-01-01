import { Schema } from "effect";
import { distanceBetween, pathLength } from "#client/pathMath.ts";
import type { WiperTouch } from "#client/trackWiperPointer.ts";
import type { WiperPath } from "#modules/chalk/shapes.ts";

type Point = readonly [number, number];

// One pass of this window's wiper, wet finger or water drops over a sheet, in thousandths of the sheet's width. It is painted before it is saved, so
// it also holds what was sent to the server: how many of its raw `points`, and the shorter, simplified list that the server got for them.
export type OwnWiperPath = typeof WiperPath.Type &
	Pick<WiperTouch, "letterCentresByNote"> & {
		readonly isOpen: boolean;
		readonly sent: { readonly rawPointCount: number; readonly simplifiedPoints: readonly Point[] };
	};

export const OwnWiperPaths = Schema.Array(Schema.declare((value): value is OwnWiperPath => typeof value === "object"));

const MAX_PATH_POINTS = 300;

function hasComeBack({ points, size }: OwnWiperPath, newPoint: Point) {
	return points.some((point, index) => {
		const isClose = distanceBetween(point, newPoint) < size * 0.5;
		return isClose && pathLength([...points.slice(index), newPoint]) > size * 1.5;
	});
}

// A path takes chalk away once, however often it crosses itself. So a wiper that comes back to where it was starts a new path, and rubbing back and
// forth takes more.
function isComplete(path: OwnWiperPath, newPoint: Point) {
	return path.tool === "wiper" ? hasComeBack(path, newPoint) : path.points.length >= MAX_PATH_POINTS;
}

export function liftWiper(ownWiperPaths: readonly OwnWiperPath[]): readonly OwnWiperPath[] {
	return ownWiperPaths.map((path) => (path.isOpen ? { ...path, isOpen: false } : path));
}

export function keepOnlySavedPaths(ownWiperPaths: readonly OwnWiperPath[]): readonly OwnWiperPath[] {
	return ownWiperPaths
		.filter(({ sent }) => sent.rawPointCount > 0)
		.map(({ sent: { simplifiedPoints }, ...path }) => ({
			...path,
			isOpen: false,
			points: simplifiedPoints,
			sent: { rawPointCount: simplifiedPoints.length, simplifiedPoints },
		}));
}

export function extendWiperPath(
	ownWiperPaths: readonly OwnWiperPath[],
	{ at, x, y, ...wiper }: Pick<OwnWiperPath, "strength" | "tool"> & WiperTouch,
	windowKey: string,
): readonly OwnWiperPath[] {
	function startPath(points: readonly Point[]): readonly OwnWiperPath[] {
		const key = `${windowKey}-${ownWiperPaths.length}`;
		const sent = { rawPointCount: 0, simplifiedPoints: [] };
		return [...liftWiper(ownWiperPaths), { ...wiper, beganAt: at, isOpen: true, key, points, sent }];
	}
	const newPoint = [x, y] as const;
	const path = ownWiperPaths.at(-1);
	const lastPoint = path?.points.at(-1);
	if (path === undefined || lastPoint === undefined || !path.isOpen || path.sheet !== wiper.sheet || path.tool !== wiper.tool) {
		return startPath([newPoint]);
	}
	if (distanceBetween(lastPoint, newPoint) < path.size / 6) {
		return ownWiperPaths;
	}
	if (isComplete(path, newPoint)) {
		return startPath([lastPoint, newPoint]);
	}
	const extendedPath = {
		...path,
		letterCentresByNote: new Map([...path.letterCentresByNote, ...wiper.letterCentresByNote]),
		points: [...path.points, newPoint],
	};
	return [...ownWiperPaths.slice(0, -1), extendedPath];
}
