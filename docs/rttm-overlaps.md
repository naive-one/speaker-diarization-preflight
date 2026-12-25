# Overlap Detection & NIST RTTM Preflight

Standard NIST RTTM lines follow the 10-column schema:

```text
SPEAKER <file-id> <channel> <start-sec> <duration-sec> <NA> <NA> <speaker-id> <NA> <NA>
```

## Why Whole-File Global Diarization Matters

Splitting an hour-long recording before diarization causes speaker IDs to swap across chunk boundaries. Always run diarization once over a compact 16 kHz mono MP3 proxy of the entire recording, then detect cross-talk overlap intervals (`[t0 - 0.06s, t1 + 0.06s]`) before selectively invoking two-speaker unmixing.

Try the browser-based [online speaker diarization](https://talksplit.com/speaker-diarization-online) and [separate two voices](https://talksplit.com/separate-two-voices) workflow on [TalkSplit](https://talksplit.com/).
