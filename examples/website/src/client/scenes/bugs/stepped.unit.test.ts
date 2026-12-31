import { expect, it } from "vitest";
import { flooded, START, sent, skipped } from "#client/scenes/bugs/stepped.ts";

it("without Quality the bugs eat the flower", () => {
	const later = skipped(START, 12);
	expect(later.health).toBeLessThan(0.4);
	expect(later.bugs.length).toBeGreaterThanOrEqual(5);
});

it("Quality eats every bug, heals the flower and tells the agent what to do", () => {
	const later = skipped(sent(START), 4);
	expect(later).toMatchObject({ bugs: [], learnt: 1 });
	expect(later.health).toBeGreaterThan(0.95);
});

it("Quality comes by itself when nobody sends it", () => {
	expect(skipped(START, 13).sentAt).toBeNull();
	expect(skipped(START, 15).sentAt).toBeGreaterThan(13);
});

it("each press brings more bugs than the last one, and none of them survives", () => {
	const first = flooded(skipped(sent(START), 4));
	const second = flooded(skipped(first, 5));
	expect([first.coming, second.coming]).toStrictEqual([3, 6]);
	expect(skipped(second, 9)).toMatchObject({ bugs: [], coming: 0 });
});
