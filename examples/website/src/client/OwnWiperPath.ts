import { Schema } from "effect";
import { distanceBetween } from "#client/pathMath.ts";
import type { WiperTouch } from "#client/trackWiperPointer.ts";
import type { WiperPath } from "#modules/chalk/shapes.ts";

type Point = readonly [number, number];

type TouchWithTool = Pick<typeof WiperPath.Type, "strength" | "tool"> & WiperTouch;

// One pass of this window's wiper, wet finger or water drops over a sheet, in thousandths of the sheet's width. It is painted before it is saved, so
// it also holds what was sent to the server: how many of its raw `points`, and the shorter, simplified list that the server got for them.
export interface OwnWiperPath extends Pick<typeof WiperPath.Type, "beganAt" | "key" | "sheet" | "size" | "strength" | "tool"> {
	readonly isOpen: boolean;
	readonly letterCentresByNote: WiperTouch["letterCentresByNote"];
	readonly points: readonly Point[];
	readonly sent: { readonly rawPointCount: number; readonly simplifiedPoints: readonly Point[] };
}

export const OwnWiperPaths = Schema.Array(Schema.declare((value): value is OwnWiperPath => typeof value === "object"));

const MAX_PATH_POINTS = 300;

function hasComeBack({ points, size }: OwnWiperPath, newPoint: Point) {
	const minDistanceTravelled = size * 1.5;
	const maxDistanceApart = size * 0.5;
	let distanceTravelled = 0;
	let laterPoint = newPoint;
	for (const point of points.toReversed()) {
		distanceTravelled += distanceBetween(laterPoint, point);
		laterPoint = point;
		if (distanceTravelled > minDistanceTravelled && distanceBetween(point, newPoint) < maxDistanceApart) {
			return true;
		}
	}
	return false;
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
		.map((path) => {
			const points = path.sent.simplifiedPoints;
			return { ...path, isOpen: false, points, sent: { rawPointCount: points.length, simplifiedPoints: points } };
		});
}

export function extendWiperPath(ownWiperPaths: readonly OwnWiperPath[], touch: TouchWithTool, windowKey: string): readonly OwnWiperPath[] {
	const { at, letterCentresByNote, sheet, size, strength, tool } = touch;
	function startPath(points: readonly Point[]): readonly OwnWiperPath[] {
		const key = `${windowKey}-${ownWiperPaths.length}`;
		const sent = { rawPointCount: 0, simplifiedPoints: [] };
		return [...liftWiper(ownWiperPaths), { beganAt: at, isOpen: true, key, letterCentresByNote, points, sent, sheet, size, strength, tool }];
	}
	const newPoint = [touch.x, touch.y] as const;
	const path = ownWiperPaths.at(-1);
	const lastPoint = path?.points.at(-1);
	if (path === undefined || lastPoint === undefined || !path.isOpen || path.sheet !== sheet || path.tool !== tool) {
		return startPath([newPoint]);
	}
	const minPointDistance = path.size / 6;
	if (distanceBetween(lastPoint, newPoint) < minPointDistance) {
		return ownWiperPaths;
	}
	if (isComplete(path, newPoint)) {
		return startPath([lastPoint, newPoint]);
	}
	const extendedPath = {
		...path,
		letterCentresByNote: new Map([...path.letterCentresByNote, ...letterCentresByNote]),
		points: [...path.points, newPoint],
	};
	return [...ownWiperPaths.slice(0, -1), extendedPath];
}
