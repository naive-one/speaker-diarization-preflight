# Complementary Hann Overlap-Add & 48 kHz Stem Math

When vocal separation runs in 5-minute (`300s`) chunks with a `4s` crossfade overlap, the fade-out and fade-in curves must satisfy `w_out[i] + w_in[i] = 1.0` across `round(overlapSec * fileSampleRate)` samples. Deriving overlap samples from the decoded chunk sample rate prevents subtle cumulative drift over 60–120 minute episodes.

For multi-track studio post-production, see the [podcast speaker splitter](https://talksplit.com/podcast-speaker-splitter) and [separate dialogue from music](https://talksplit.com/separate-dialogue-from-music) pages on [TalkSplit](https://talksplit.com/).
