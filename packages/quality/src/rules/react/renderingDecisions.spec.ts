import { jsxConditionals } from "#rules/react/jsxConditionals.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

type Line = readonly [code: string, decision?: "decides"];

const orders: readonly Line[] = [
	["export function OrderPage({ customer, draft, onRetry, open, orders, pending, total }) {"],
	["	const notice = pending && <p>Loading…</p>;", "decides"],
	["	const heading = customer ?? <Anonymous />;", "decides"],
	["	const footer = draft || <NoDraft />;", "decides"],
	["	const list = orders.length === 0 ? null : <>{orders.map((order) => <Order key={order.id} order={order} />)}</>;", "decides"],
	["	let retry = null;"],
	["	if (onRetry !== undefined) {"],
	["		retry = (", "decides"],
	["			<button onClick={onRetry}>Retry</button>"],
	["		);"],
	["	}"],
	["	return ("],
	["		<main>"],
	["			{notice}"],
	["			<h1>{heading}</h1>"],
	["			{open && total > 0 && <Total total={total} />}", "decides"],
	["			{draft ? <Draft /> : null}", "decides"],
	["			<Toggle icon={open ? <Up /> : <Down />} />", "decides"],
	["			<p>{total && total.currency}</p>", "decides"],
	['			<p>{total === 1 ? "1 order" : counted(total)}</p>', "decides"],
	["			{list}"],
	["			{retry}"],
	["			{footer}"],
	["		</main>"],
	["	);"],
	["}"],
	["function OrderStatus({ order }) {"],
	["	return order.paid ? (", "decides"],
	["		<Paid />"],
	["	) : order.sent ? (", "decides"],
	["		<Sent />"],
	["	) : null;"],
	["}"],
	["const lateColumn = { cell: ({ row }) => (row.late ? <Late /> : null) };", "decides"],
];

const receipts: readonly Line[] = [
	["export function ReceiptPage({ customer, error, open, receipts, total }) {"],
	['	const title = customer ? customer.name : "Receipts";'],
	["	if (receipts.length === 0) {"],
	["		return <p>No receipts.</p>;"],
	["	}"],
	["	return ("],
	['		<main aria-label={open && title} className={open ? "open" : "closed"}>'],
	["			<h1>{title}</h1>"],
	['			<p>{customer?.city ?? "No address"}</p>'],
	['			<p>{open && total > 0 ? "Unpaid" : "Paid"}</p>'],
	["			<p>{amount(total, open ? euros : cents)}</p>"],
	["			<Total {...(open ? due : paid)} />"],
	["			{receipts.filter((receipt) => receipt.sent && receipt.total > 0).map((receipt) => <Receipt key={receipt.id} receipt={receipt} />)}"],
	["			<ReceiptError error={error} />"],
	["		</main>"],
	["	);"],
	["}"],
	["function ReceiptError({ error }) {"],
	["	if (error === undefined) {"],
	["		return null;"],
	["	}"],
	['	return <p role="alert">{error.message}</p>;'],
	["}"],
	["story.view = <ReceiptPage />;"],
];

ruleStory.it(
	"react/jsx-conditionals reports every expression that picks JSX, or text in a JSX child, and accepts early returns, attributes and plain labels",
	[
		repositoryHas(
			{ content: orders.map(([code]) => code).join("\n"), path: "src/orders.tsx" },
			{ content: receipts.map(([code]) => code).join("\n"), path: "src/receipts.tsx" },
		),
	],
	function* ({ check, locations }) {
		yield* check(jsxConditionals);

		yield* assertThat(yield* locations(), (actual) =>
			actual.toEqual(orders.flatMap(([, decision], index) => (decision === undefined ? [] : [`src/orders.tsx:${index + 1}`]))),
		);
	},
);
