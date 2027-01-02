import { Predicate } from "effect";
import type { View } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import type { Controls } from "#ui/draw/given.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { drawsItself } from "#ui/schema/drawsItself.ts";
import type { Group, Plan, Values } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";

type Draws = (label: unknown) => View.Content<ViewMessage>;

// Whether nothing inside is left for the form to draw, so that no heading stands over nothing.
function isEmpty(plan: Plan, path: string, isLeft: (path: string, name: string, plan: Plan) => boolean): boolean {
	return (
		plan.kind === "group" && plan.fields.every(([name, each]) => !isLeft(`${path}.${name}`, name, each) || isEmpty(each, `${path}.${name}`, isLeft))
	);
}

// What the view wrote inside `rest({ … })` was drawn before the fields above it, and the first mistake to fix is the topmost one.
function inItsPlace({ names }: Drawing["drawn"], path: string) {
	for (const [each, label] of [...names].filter(([name]) => isInside(name, path))) {
		names.delete(each);
		names.set(each, label);
	}
}

export function restOf(drawing: Drawing, group: Group, prefix: string, fieldsOf: (drawing: Drawing) => Controls) {
	return (said: Values = {}) => {
		const { drawn, h } = drawing;
		const fields = fieldsOf({ ...drawing, byItself: true });
		const byHand = new Set([...drawn.hand, ...drawn.handBefore]);
		function isPicked({ brand = "" }: Plan) {
			return drawing.picks.has(brand);
		}
		function isLeft(path: string, name: string, plan: Plan) {
			return !byHand.has(path) && drawsItself(name, plan, isPicked);
		}
		return Stack(h)
			.class("kit-form-rest")
			.children(
				group.map(([name, plan]) => {
					const path = prefix + name;
					const isSaid = Object.hasOwn(said, name);
					const own = isSaid ? said[name] : undefined;
					if (isSaid && (!Predicate.isString(own) || own === "")) {
						inItsPlace(drawn, path);
						return trusted<View.Content<ViewMessage> | null>(own || null);
					}
					const isAway = own === undefined && (!isLeft(path, name, plan) || isEmpty(plan, path, isLeft));
					return isAway ? null : trusted<Draws>(fields[name])(own);
				}),
			);
	};
}
