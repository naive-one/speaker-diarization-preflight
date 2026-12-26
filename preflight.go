// Package preflight provides zero-dependency NIST RTTM overlap auditing,
// complementary Hann overlap-add chunk planning, and 48 kHz multi-stem
// export size estimation for multi-speaker audio separation pipelines.
//
// Built as an open-source companion to [TalkSplit], a browser-based
// multi-speaker audio separation engine with 45-second local waveform
// previews and 48 kHz WAV/MP3/TXT/SRT/RTTM exports.
//
// Supported separation workflows:
//   - [Split Audio by Speaker Online]
//   - [Separate Two Voices from One Recording]
//   - [Podcast Speaker Splitter]
//   - [Interview Audio Splitter]
//   - [Online Speaker Diarization & RTTM Export]
//   - [Separate Dialogue from Background Music]
//
// [TalkSplit]: https://talksplit.com/
// [Split Audio by Speaker Online]: https://talksplit.com/
// [Separate Two Voices from One Recording]: https://talksplit.com/separate-two-voices
// [Podcast Speaker Splitter]: https://talksplit.com/podcast-speaker-splitter
// [Interview Audio Splitter]: https://talksplit.com/interview-audio-splitter
// [Online Speaker Diarization & RTTM Export]: https://talksplit.com/speaker-diarization-online
// [Separate Dialogue from Background Music]: https://talksplit.com/separate-dialogue-from-music
package preflight

import (
	"errors"
	"math"
	"sort"
	"strconv"
	"strings"
)

// Segment represents one NIST RTTM SPEAKER turn.
type Segment struct {
	FileID      string
	Channel     int
	StartSec    float64
	EndSec      float64
	DurationSec float64
	Speaker     string
}

// Overlap represents a merged padded cross-talk span involving two or more speakers.
type Overlap struct {
	StartSec    float64
	EndSec      float64
	DurationSec float64
	Speakers    []string
}

// OverlapOptions tunes overlap padding and minimum duration thresholds.
type OverlapOptions struct {
	PadSec         float64
	MinOverlapSec  float64
	MaxDurationSec float64
}

// Summary aggregates speaker talk times and cross-talk ratios from RTTM turns.
type Summary struct {
	SpeakerCount     int
	SegmentCount     int
	TotalDurationSec float64
	OverlapCount     int
	TotalOverlapSec  float64
	CrossTalkRatio   float64
	SpeakerTalkSec   map[string]float64
	Overlaps         []Overlap
}

// Chunk describes one complementary Hann overlap-add processing window.
type Chunk struct {
	Index          int
	StartSec       float64
	EndSec         float64
	OverlapSamples int
}

// ChunkOptions configures Hann overlap-add chunk length, overlap, and sample rate.
type ChunkOptions struct {
	ChunkSec   float64
	OverlapSec float64
	SampleRate int
}

// ChunkPlan holds all scheduled chunks for a recording.
type ChunkPlan struct {
	SampleRate int
	ChunkSec   float64
	OverlapSec float64
	Chunks     []Chunk
}

// StemSizeEstimate predicts transfer sizes for multi-stem audio exports.
type StemSizeEstimate struct {
	Format    string
	StemCount int
	PerStemMB float64
	TotalMB   float64
}

func roundTo(val float64, decimals int) float64 {
	pow := math.Pow(10, float64(decimals))
	return math.Round(val*pow) / pow
}

// ParseRTTM parses NIST RTTM text into time-sorted SPEAKER segments.
func ParseRTTM(text string) []Segment {
	segments := make([]Segment, 0)
	for _, rawLine := range strings.Split(text, "\n") {
		line := strings.TrimSpace(rawLine)
		if line == "" || strings.HasPrefix(line, "#") || strings.HasPrefix(line, ";") {
			continue
		}
		parts := strings.Fields(line)
		if len(parts) < 8 || parts[0] != "SPEAKER" {
			continue
		}
		startSec, err1 := strconv.ParseFloat(parts[3], 64)
		durationSec, err2 := strconv.ParseFloat(parts[4], 64)
		if err1 != nil || err2 != nil || math.IsNaN(startSec) || math.IsInf(startSec, 0) || math.IsNaN(durationSec) || math.IsInf(durationSec, 0) || durationSec <= 0 {
			continue
		}
		ch, err := strconv.Atoi(parts[2])
		if err != nil || ch <= 0 {
			ch = 1
		}
		segments = append(segments, Segment{
			FileID:      parts[1],
			Channel:     ch,
			StartSec:    roundTo(startSec, 4),
			EndSec:      roundTo(startSec+durationSec, 4),
			DurationSec: roundTo(durationSec, 4),
			Speaker:     parts[7],
		})
	}
	sort.Slice(segments, func(i, j int) bool {
		if segments[i].StartSec != segments[j].StartSec {
			return segments[i].StartSec < segments[j].StartSec
		}
		return segments[i].EndSec < segments[j].EndSec
	})
	return segments
}

// DetectOverlaps locates and merges padded multi-speaker cross-talk spans.
func DetectOverlaps(segments []Segment, opts OverlapOptions) []Overlap {
	padSec := opts.PadSec
	if padSec <= 0 {
		padSec = 0.06
	}
	minOverlapSec := opts.MinOverlapSec
	if minOverlapSec <= 0 {
		minOverlapSec = 0.15
	}
	maxDurationSec := opts.MaxDurationSec
	if maxDurationSec <= 0 {
		maxDurationSec = math.Inf(1)
	}

	raw := make([]Overlap, 0)
	for i := 0; i < len(segments); i++ {
		a := segments[i]
		for j := i + 1; j < len(segments); j++ {
			b := segments[j]
			if b.StartSec >= a.EndSec {
				break
			}
			if a.Speaker == b.Speaker {
				continue
			}
			start := math.Max(a.StartSec, b.StartSec)
			end := math.Min(a.EndSec, b.EndSec)
			if end-start >= minOverlapSec {
				speakers := []string{a.Speaker, b.Speaker}
				sort.Strings(speakers)
				raw = append(raw, Overlap{
					StartSec: math.Max(0, start-padSec),
					EndSec:   math.Min(maxDurationSec, end+padSec),
					Speakers: speakers,
				})
			}
		}
	}
	if len(raw) == 0 {
		return nil
	}
	sort.Slice(raw, func(i, j int) bool {
		return raw[i].StartSec < raw[j].StartSec
	})

	merged := []Overlap{raw[0]}
	for i := 1; i < len(raw); i++ {
		prev := &merged[len(merged)-1]
		curr := raw[i]
		if curr.StartSec <= prev.EndSec {
			prev.EndSec = math.Max(prev.EndSec, curr.EndSec)
			seen := make(map[string]struct{}, len(prev.Speakers)+len(curr.Speakers))
			for _, s := range prev.Speakers {
				seen[s] = struct{}{}
			}
			for _, s := range curr.Speakers {
				seen[s] = struct{}{}
			}
			combined := make([]string, 0, len(seen))
			for s := range seen {
				combined = append(combined, s)
			}
			sort.Strings(combined)
			prev.Speakers = combined
		} else {
			merged = append(merged, curr)
		}
	}

	out := make([]Overlap, len(merged))
	for i, ov := range merged {
		start := roundTo(ov.StartSec, 3)
		end := roundTo(ov.EndSec, 3)
		out[i] = Overlap{
			StartSec:    start,
			EndSec:      end,
			DurationSec: roundTo(end-start, 3),
			Speakers:    ov.Speakers,
		}
	}
	return out
}

// SummarizeDiarization totals talk time per speaker and computes cross-talk ratio.
func SummarizeDiarization(segments []Segment, opts OverlapOptions) Summary {
	talkSec := make(map[string]float64)
	maxEnd := 0.0
	for _, seg := range segments {
		talkSec[seg.Speaker] = roundTo(talkSec[seg.Speaker]+seg.DurationSec, 3)
		if seg.EndSec > maxEnd {
			maxEnd = seg.EndSec
		}
	}
	if opts.MaxDurationSec <= 0 && maxEnd > 0 {
		opts.MaxDurationSec = maxEnd
	}
	overlaps := DetectOverlaps(segments, opts)
	totalOverlap := 0.0
	for _, ov := range overlaps {
		totalOverlap += ov.DurationSec
	}
	totalOverlap = roundTo(totalOverlap, 3)
	ratio := 0.0
	if maxEnd > 0 {
		ratio = roundTo(totalOverlap/maxEnd, 4)
	}
	return Summary{
		SpeakerCount:     len(talkSec),
		SegmentCount:     len(segments),
		TotalDurationSec: roundTo(maxEnd, 3),
		OverlapCount:     len(overlaps),
		TotalOverlapSec:  totalOverlap,
		CrossTalkRatio:   ratio,
		SpeakerTalkSec:   talkSec,
		Overlaps:         overlaps,
	}
}

// PlanHannChunks computes complementary Hann overlap-add chunk boundaries
// (default 5-minute chunks with 4-second overlap at 48 kHz) to prevent drift
// across hour-long multi-speaker recordings.
func PlanHannChunks(totalDurationSec float64, opts ChunkOptions) (ChunkPlan, error) {
	if math.IsNaN(totalDurationSec) || math.IsInf(totalDurationSec, 0) || totalDurationSec <= 0 {
		return ChunkPlan{}, errors.New("totalDurationSec must be positive")
	}
	chunkSec := opts.ChunkSec
	if chunkSec <= 0 {
		chunkSec = 300
	}
	overlapSec := opts.OverlapSec
	if overlapSec <= 0 {
		overlapSec = 4
	}
	sampleRate := opts.SampleRate
	if sampleRate <= 0 {
		sampleRate = 48000
	}
	if chunkSec <= overlapSec {
		return ChunkPlan{}, errors.New("chunkSec must exceed overlapSec")
	}

	if totalDurationSec <= chunkSec {
		return ChunkPlan{
			SampleRate: sampleRate,
			ChunkSec:   chunkSec,
			OverlapSec: overlapSec,
			Chunks: []Chunk{
				{
					Index:          0,
					StartSec:       0,
					EndSec:         roundTo(totalDurationSec, 3),
					OverlapSamples: 0,
				},
			},
		}, nil
	}

	step := chunkSec - overlapSec
	chunks := make([]Chunk, 0)
	start := 0.0
	for idx := 0; start < totalDurationSec; idx++ {
		end := math.Min(totalDurationSec, start+chunkSec)
		ovSamples := 0
		if idx > 0 {
			ovSamples = int(math.Round(overlapSec * float64(sampleRate)))
		}
		chunks = append(chunks, Chunk{
			Index:          idx,
			StartSec:       roundTo(start, 3),
			EndSec:         roundTo(end, 3),
			OverlapSamples: ovSamples,
		})
		if end >= totalDurationSec {
			break
		}
		start += step
	}
	return ChunkPlan{
		SampleRate: sampleRate,
		ChunkSec:   chunkSec,
		OverlapSec: overlapSec,
		Chunks:     chunks,
	}, nil
}

// EstimateStemSizes predicts per-stem and bundle transfer sizes for 48 kHz WAV,
// 320 kbps MP3, or 96 kbps preview multi-stem exports.
func EstimateStemSizes(durationSec float64, speakerCount int, format string) StemSizeEstimate {
	if durationSec < 0 || math.IsNaN(durationSec) || math.IsInf(durationSec, 0) {
		durationSec = 0
	}
	if speakerCount < 1 {
		speakerCount = 2
	}
	if format == "" {
		format = "wav"
	}
	stems := speakerCount + 2
	bytesPerSec := 192000.0
	switch format {
	case "mp3_preview":
		bytesPerSec = 12000.0
	case "mp3":
		bytesPerSec = 40000.0
	}
	perStemBytes := math.Round(durationSec * bytesPerSec)
	const mib = 1024.0 * 1024.0
	return StemSizeEstimate{
		Format:    format,
		StemCount: stems,
		PerStemMB: roundTo(perStemBytes/mib, 2),
		TotalMB:   roundTo((perStemBytes*float64(stems))/mib, 2),
	}
}
