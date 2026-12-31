// What each notification that stays looks like, whatever the app declares.
export const STANDING_VIEWS = `import SwiftUI

struct StandingChip: View {
    let standing: Standing

    var body: some View {
        if let word = standing.message?.h {
            Text(word)
        } else if let countdown = standing.countdown {
            // iOS gives a running time all the room there is.
            Text(timerInterval: countdown, countsDown: true).monospacedDigit().multilineTextAlignment(.trailing).frame(maxWidth: 56)
        } else if let progress = standing.progress {
            Text(progress, format: .percent.precision(.fractionLength(0)))
        }
    }
}

struct StandingProgress: View {
    let standing: Standing

    var body: some View {
        if let progress = standing.progress {
            ProgressView(value: progress)
        }
        if let countdown = standing.countdown {
            Text(timerInterval: countdown, countsDown: true).font(.title2).monospacedDigit()
        }
    }
}

struct StandingMark: View {
    var body: some View {
        Image(systemName: "bell.fill")
    }
}

struct StandingText: View {
    let standing: Standing

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(standing.title).font(.headline)
            if !standing.body.isEmpty {
                Text(standing.body).font(.subheadline).foregroundStyle(.secondary)
            }
        }
    }
}
`;
