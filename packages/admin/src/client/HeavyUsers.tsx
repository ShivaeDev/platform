import { Link } from "@tanstack/react-router";
import { useCan } from "@shivaedev/react/adapters/permissionBoundary.ts";
import { amountText } from "#client/amountText.ts";
import { ReadUsers } from "#permissions.ts";

interface HeavyUser {
	readonly amount: number;
	readonly id: string;
	readonly name: string;
}

export function HeavyUsers({ people }: { readonly people: readonly HeavyUser[] }) {
	if (people.length === 0) {
		return <p className="text-muted-foreground text-sm">Nobody yet.</p>;
	}
	return (
		<ol className="space-y-1 text-sm">
			{people.map(({ amount, id, name }) => (
				<li className="flex min-h-8 items-center justify-between gap-4" key={id}>
					<PersonName id={id} name={name} />
					<span className="tabular-nums">{amountText(amount)}</span>
				</li>
			))}
		</ol>
	);
}

function PersonName({ id, name }: Omit<HeavyUser, "amount">) {
	const allowed = useCan();
	if (!allowed(ReadUsers)) {
		return <span className="min-w-0 wrap-anywhere">{name}</span>;
	}
	return (
		<Link className="min-w-0 wrap-anywhere underline-offset-4 hover:underline" params={{ userId: id }} to="/admin/users/$userId">
			{name}
		</Link>
	);
}
