export function ShareBar({ share }: { readonly share: number }) {
	return (
		<div className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
			<div className="bg-primary/75 h-full rounded-full" style={{ width: `${share * 100}%` }} />
		</div>
	);
}
