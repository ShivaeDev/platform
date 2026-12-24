export interface ConsentPowersProps {
	readonly app: string;
	readonly can: readonly string[] | undefined;
	readonly staysConnected: boolean;
}

export function ConsentPowers({ app, can, staysConnected }: ConsentPowersProps) {
	const powers = [`use the tools of ${app} as you`, ...(can ?? []), ...(staysConnected ? ["stay connected without asking you again"] : [])];
	return (
		<section>
			<h2 style={{ fontSize: "1rem", fontWeight: 600, margin: 0 }}>It can</h2>
			<ul style={{ listStyle: "disc", margin: "0.25rem 0 0", paddingLeft: "1.25rem" }}>
				{powers.map((power) => (
					<li key={power}>{power}</li>
				))}
			</ul>
		</section>
	);
}
