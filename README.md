# speaker-diarization-preflight

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Zero-dependency Node.js CLI, **Go library**, & **stdio MCP Server** for preflighting multi-speaker audio separation pipelines:

- **NIST RTTM Overlap Auditor (`analyze-rttm` / `ParseRTTM` & `SummarizeDiarization`)**: Parses diarization timelines, totals talk time per speaker, detects padded cross-talk overlap spans, and calculates cross-talk ratios.
- **Complementary Hann Chunk Planner (`plan-chunks` / `PlanHannChunks`)**: Computes exact 5-minute + 4-second overlap-add boundaries and sample offsets to eliminate drift in hour-long recordings.
- **48 kHz Multi-Stem Size Estimator (`estimate-stems` / `EstimateStemSizes`)**: Predicts WAV 48 kHz, MP3 320 kbps, and 96 kbps preview transfer sizes.

Built as an open-source companion to [**TalkSplit**](https://talksplit.com/) — browser-based multi-speaker audio separation with 45-second local waveform preview and 48 kHz WAV/MP3/TXT/SRT/RTTM exports.

## Quick Start

```bash
# Run built-in Node test suite (Node 20+, zero npm dependencies)
npm test

# Audit a NIST RTTM file
node bin/cli.mjs analyze-rttm sample.rttm

# Plan 5-minute Hann chunks for a 60-minute podcast
node bin/cli.mjs plan-chunks 3600 48000

# Install the zero-dependency Go package
go get github.com/naive-one/speaker-diarization-preflight@v0.1.0
```

## MCP Server (JSON-RPC 2.0 over stdio)

```bash
node bin/mcp-server.mjs
```

Includes `glama.json` metadata and three tools: `analyze_rttm_overlaps`, `plan_hann_chunks`, and `estimate_stem_export_sizes`.

## Supported Separation Workflows

- [Split Audio by Speaker Online (TalkSplit)](https://talksplit.com/)
- [Separate Two Voices from One Recording](https://talksplit.com/separate-two-voices)
- [Podcast Speaker Splitter](https://talksplit.com/podcast-speaker-splitter)
- [Interview Audio Splitter](https://talksplit.com/interview-audio-splitter)
- [Online Speaker Diarization & RTTM Export](https://talksplit.com/speaker-diarization-online)
- [Separate Dialogue from Background Music](https://talksplit.com/separate-dialogue-from-music)
- [Isolate Voice from Audio](https://talksplit.com/isolate-voice-from-audio)
- [Separate Voices in Video](https://talksplit.com/separate-voices-in-video)

## Documentation & Mirrors

- **GitHub Pages**: https://naive-one.github.io/speaker-diarization-preflight/
- **Read the Docs**: https://speaker-diarization-preflight.readthedocs.io/en/latest/
- **GitBook Docs**: https://talksplit.gitbook.io/talksplit-docs/
- **Engineering Notes (Blogger)**: https://talksplit.blogspot.com/2026/12/how-to-split-overlapping-speakers-at-48.html
- **Telegraph Engineering Reference**: https://telegra.ph/Multi-Speaker-Audio-Separation-Preflight-Guide-RTTM-Overlaps-Hann-Overlap-Add--48-kHz-Stems-12-25

- **MCPServers.org Directory**: https://mcpservers.org/servers/naive-one/speaker-diarization-preflight
- **Glama MCP Directory**: https://glama.ai/mcp/servers/naive-one/speaker-diarization-preflight
- **Raindrop Resource Collection**: https://talksplit.raindrop.page/multi-speaker-audio-separation-and-podcast-diarization-tools-78604570
- **Padlet Engineering Board**: https://padlet.com/shenqione/multi-speaker-audio-separation-podcast-diarization-guide-s026qwhkxucvh1ojjmxk
- **Go Package Docs (`pkg.go.dev`)**: https://pkg.go.dev/github.com/naive-one/speaker-diarization-preflight
- **Socket.dev Security Overview**: https://socket.dev/go/package/github.com/naive-one/speaker-diarization-preflight
- **Audio Engineering Notes (Mataroa)**: https://talksplit.mataroa.blog/blog/fixing-cross-talk-bleed-and-speaker-swaps-in-single-track-audio-separation/

## Glama MCP Directory & Inspector

[![speaker-diarization-preflight MCP server](https://glama.ai/mcp/servers/naive-one/speaker-diarization-preflight/badges/score.svg)](https://glama.ai/mcp/servers/naive-one/speaker-diarization-preflight)

You can browse the three MCP tools (`analyze_rttm_overlaps`, `plan_hann_chunks`, `estimate_stem_export_sizes`), inspect the quality score, and test the server online using [MCP Inspector](https://glama.ai/mcp/inspector) via the [Glama listing](https://glama.ai/mcp/servers/naive-one/speaker-diarization-preflight).
