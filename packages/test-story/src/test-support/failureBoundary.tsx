import { Component, type ReactNode } from "react";

export function GuardedScreen({ failure }: { readonly failure: Error | null }) {
	if (failure !== null) {
		throw failure;
	}
	return <h1>Screen ready</h1>;
}

function UneditableField({ warning }: { readonly warning: boolean | undefined }) {
	if (!warning) {
		return null;
	}
	return <input value="Uneditable screen field" />;
}

export class FailureBoundary extends Component<{ readonly children: ReactNode; readonly warning?: boolean }, { readonly failure: Error | null }> {
	override state: { readonly failure: Error | null } = { failure: null };
	override componentDidCatch(failure: Error) {
		this.setState({ failure });
	}
	override render() {
		if (this.state.failure === null) {
			return this.props.children;
		}
		return (
			<section>
				<p role="alert">{this.state.failure.message}</p>
				<UneditableField warning={this.props.warning} />
			</section>
		);
	}
}
