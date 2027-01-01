export function stopTracks(stream: MediaStream) {
	for (const track of stream.getTracks()) {
		track.stop();
	}
}
