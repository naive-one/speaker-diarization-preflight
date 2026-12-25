# Speaker Diarization Preflight

Zero-dependency MIT toolkit and **stdio MCP Server** for inspecting NIST RTTM speaker timelines, auditing cross-talk overlap spans, and planning complementary Hann overlap-add chunks for 48 kHz multi-speaker separation.

Built alongside [**TalkSplit**](https://talksplit.com/) — an online tool to [split audio by speaker](https://talksplit.com/) without subscriptions.

## Core Workflows

- **Two-Speaker Cross-Talk Cleanup**: Isolate overlapping voices while preserving solo segments untouched at 48 kHz — see [separate two voices](https://talksplit.com/separate-two-voices).
- **Long-Form Podcast Post-Production**: Plan 5-minute + 4-second Hann overlap-add windows for hour-long episodes — see [podcast speaker splitter](https://talksplit.com/podcast-speaker-splitter).
- **Journalism & Research Interviews**: Generate speaker-separated stems, TXT transcripts, SRT captions, and NIST RTTM timelines — see [interview audio splitter](https://talksplit.com/interview-audio-splitter) and [online speaker diarization](https://talksplit.com/speaker-diarization-online).
- **Dialogue vs. Background Music**: Keep background music and room ambience on a dedicated track — see [separate dialogue from music](https://talksplit.com/separate-dialogue-from-music).

## Companion Guides

- [GitHub Repository (MIT CLI + MCP Server)](https://github.com/naive-one/speaker-diarization-preflight)
- [Overlap Detection & RTTM Specification](rttm-overlaps.md)
- [Hann Chunking & Stem Math](hann-chunking.md)
- [MCP Server Setup](mcp-server.md)
- [Engineering Quick Reference on Telegraph](https://telegra.ph/Multi-Speaker-Audio-Separation-Preflight-Guide-RTTM-Overlaps-Hann-Overlap-Add--48-kHz-Stems-12-25)
