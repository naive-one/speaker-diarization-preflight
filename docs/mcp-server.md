# Running the Stdio MCP Server

Add `speaker-diarization-preflight` to any MCP-compatible host (Claude Desktop, Cursor, Windsurf):

```json
{
  "mcpServers": {
    "speaker-diarization-preflight": {
      "command": "node",
      "args": ["./bin/mcp-server.mjs"]
    }
  }
}
```

Exposed tools:

1. `analyze_rttm_overlaps` — parses NIST RTTM text and reports speaker talk times, overlap count, and cross-talk ratio.
2. `plan_hann_chunks` — calculates exact 5-minute + 4-second Hann overlap-add chunk offsets.
3. `estimate_stem_export_sizes` — computes multi-track WAV 48 kHz / MP3 320k / 96k export sizes.

Companion web app: [TalkSplit — Split Audio by Speaker](https://talksplit.com/) | [Interview Audio Splitter](https://talksplit.com/interview-audio-splitter).
