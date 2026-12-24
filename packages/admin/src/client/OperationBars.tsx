import { amountText } from "#client/amountText.ts";
import { operationName } from "#client/operationName.ts";

interface OperationBarsProps {
	readonly empty: string;
	readonly operations: readonly { readonly amount: number; readonly name: string }[];
}

export function OperationBars({ empty, operations }: OperationBarsProps) {
	if (operations.length === 0) {
		return <p className="text-muted-foreground text-sm">{empty}</p>;
	}
	const most = Math.max(1, ...operations.map(({ amount }) => amount));
	return (
		<ul className="space-y-3">
			{operations.map(({ amount, name }) => (
				<li key={name}>
					<OperationLabel amount={amount} name={name} />
					<div className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
						<div className="bg-primary/75 h-full rounded-full" style={{ width: `${(amount / most) * 100}%` }} />
					</div>
				</li>
			))}
		</ul>
	);
}

function OperationLabel({ amount, name }: OperationBarsProps["operations"][number]) {
	const { action, feature } = operationName(name);
	const uses = amount === 0 ? "never" : amountText(amount);
	return (
		<p className="flex items-baseline justify-between gap-4 text-sm">
			<span className="min-w-0 wrap-anywhere">
				{action} <span className="text-muted-foreground">{feature}</span>
			</span>
			<span className="tabular-nums">{uses}</span>
		</p>
	);
}
