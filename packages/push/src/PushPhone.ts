interface Part {
	readonly looks?: Readonly<Record<string, { readonly pictures: Readonly<Record<string, string>> }>>;
	readonly sounds?: Readonly<Record<string, string>>;
}

// The app's own declaration of its phone apps, of which push reads what the installed half draws and plays.
export interface PushPhone {
	readonly parts?: { readonly push?: Part };
}

type PartOf<TPhone> = TPhone extends { readonly parts?: infer TParts }
	? NonNullable<TParts> extends { readonly push: infer TPush }
		? TPush
		: never
	: never;

type PicturesOf<TLook> = TLook extends { readonly pictures: infer TPictures } ? keyof TPictures & string : never;

// A look with one of its own pictures, such as "evening/calm".
export type LookOf<TPhone> =
	PartOf<TPhone> extends { readonly looks: infer TLooks }
		? { [TName in keyof TLooks & string]: `${TName}/${PicturesOf<TLooks[TName]>}` }[keyof TLooks & string]
		: never;

export type SoundOf<TPhone> = PartOf<TPhone> extends { readonly sounds: infer TSounds } ? keyof TSounds & string : never;
