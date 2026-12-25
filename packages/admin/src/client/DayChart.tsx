import { DateTime, Option } from "effect";
import { type PointerEvent, useState } from "react";
import { amountText } from "#client/amountText.ts";

interface DayChartProps {
	readonly days: readonly { readonly day: string; readonly value: number }[];
	readonly unit: string;
}

function dayText(day: string) {
	return Option.match(DateTime.make(day), {
		onNone: () => day,
		onSome: (time) => DateTime.formatUtc(time, { day: "numeric", month: "short" }),
	});
}

// The label moves along with the bars, from the left edge of the chart at the first to the right edge at the last, so large text stays on the screen.
function labelPlace(along: number) {
	return { left: `${along * 100}%`, transform: `translateX(-${along * 100}%)` };
}

// The label of a bar is always in the page for a screen reader, and the pointer makes it visible. A finger leaves with every tap, so its label stays.
export function DayChart({ days, unit }: DayChartProps) {
	const [pointed, point] = useState<string>();
	function handlePointerLeave({ pointerType }: PointerEvent) {
		if (pointerType !== "touch") {
			point(undefined);
		}
	}
	const most = Math.max(1, ...days.map(({ value }) => value));
	return (
		<figure>
			<p className="text-muted-foreground mb-1 text-xs tabular-nums">{amountText(most)}</p>
			<ol className="relative flex h-36 items-stretch gap-0.5 border-y" onPointerLeave={handlePointerLeave}>
				{days.map(({ day, value }, index) => (
					<li
						className="group data-pointed:bg-muted flex min-w-0 flex-1 items-end"
						data-pointed={day === pointed || undefined}
						key={day}
						onPointerEnter={() => point(day)}
					>
						<span className="bg-primary/75 group-data-pointed:bg-primary w-full rounded-t-sm" style={{ height: `${(value / most) * 100}%` }} />
						<span
							className="bg-card pointer-events-none absolute bottom-full z-10 mb-1 w-max max-w-full rounded-md border px-2 py-1 text-xs opacity-0 group-data-pointed:opacity-100"
							style={labelPlace(index / Math.max(1, days.length - 1))}
						>
							{`${dayText(day)}: ${amountText(value)} ${unit}`}
						</span>
					</li>
				))}
			</ol>
			<figcaption className="text-muted-foreground mt-1.5 flex justify-between text-xs">
				<span>{dayText(days.at(0)?.day ?? "")}</span>
				<span>Today</span>
			</figcaption>
		</figure>
	);
}
