import { FeedbackForm } from "#client/FeedbackForm.tsx";

export function CrashFeedback({ crash }: { readonly crash: string }) {
	return (
		<section aria-label="Tell us what happened" className="mx-auto w-full max-w-md px-6 pb-8">
			<FeedbackForm crash={crash} label="What did you do just before this?" />
		</section>
	);
}
