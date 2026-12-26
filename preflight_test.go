package preflight

import "testing"

func TestParseAndSummarizeRTTM(t *testing.T) {
	sample := `
SPEAKER episode01 1 0.000 5.000 <NA> <NA> SPEAKER_00 <NA> <NA>
SPEAKER episode01 1 4.200 4.000 <NA> <NA> SPEAKER_01 <NA> <NA>
`
	segs := ParseRTTM(sample)
	if len(segs) != 2 {
		t.Fatalf("expected 2 segments, got %d", len(segs))
	}
	summary := SummarizeDiarization(segs, OverlapOptions{})
	if summary.SpeakerCount != 2 || summary.OverlapCount != 1 {
		t.Fatalf("unexpected summary: %+v", summary)
	}
}

func TestPlanHannChunks(t *testing.T) {
	plan, err := PlanHannChunks(3600, ChunkOptions{})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if len(plan.Chunks) < 12 {
		t.Fatalf("expected at least 12 chunks for 60m recording, got %d", len(plan.Chunks))
	}
	if plan.Chunks[1].OverlapSamples != 192000 {
		t.Fatalf("expected 192000 overlap samples at 48 kHz, got %d", plan.Chunks[1].OverlapSamples)
	}
}

func TestEstimateStemSizes(t *testing.T) {
	est := EstimateStemSizes(600, 2, "wav")
	if est.StemCount != 4 || est.PerStemMB <= 0 || est.TotalMB <= est.PerStemMB {
		t.Fatalf("unexpected estimate: %+v", est)
	}
}
