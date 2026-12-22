// A fixed sealing example for any decoder of the envelope, computed independently with Node's AES-256-GCM; the README repeats it.
export const SEAL_VECTOR = {
	key: "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
	message: { b: "The fern needs water", i: "00000000-0000-4000-8000-000000000000", r: "/notes/fern", t: "Water the plants" },
	nonce: "oKGio6Slpqeoqaqr",
	plaintext: '{"b":"The fern needs water","i":"00000000-0000-4000-8000-000000000000","r":"/notes/fern","t":"Water the plants"}',
	sealed:
		"oKGio6SlpqeoqaqrnToeD3/pVtcHReG2dRTgsBXJPWOywCMY+XwEql3CVzvwRnfPnxJjDW+xNPg5Sq7Ndyt2ZVrgKk5sbjtulEC1gISMtV8Ah8jChsDFOqCgo86oeITCoLP3WMJXSriLuBr1++FZi3fG6rvut2c+8fvPVV80fEUN+cWka+v59nXBLvc=",
} as const;
