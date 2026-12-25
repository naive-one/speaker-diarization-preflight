/**
 * Complementary Hann overlap-add chunk planner & 48 kHz stem size estimator.
 */

export function planHannChunks(totalDurationSec, options = {}) {
  const dur = Number(totalDurationSec);
  const chunkSec = Number.isFinite(options.chunkSec) ? options.chunkSec : 300;
  const overlapSec = Number.isFinite(options.overlapSec) ? options.overlapSec : 4;
  const sampleRate = Number.isFinite(options.sampleRate) ? options.sampleRate : 48000;
  if (!Number.isFinite(dur) || dur <= 0) {
    throw new RangeError('totalDurationSec must be positive');
  }
  if (chunkSec <= overlapSec) {
    throw new RangeError('chunkSec must exceed overlapSec');
  }
  const chunks = [];
  if (dur <= chunkSec) {
    chunks.push({
      index: 0,
      startSec: 0,
      endSec: Number(dur.toFixed(3)),
      overlapSamples: 0,
    });
    return { sampleRate, chunkSec, overlapSec, chunks };
  }
  const step = chunkSec - overlapSec;
  let start = 0;
  let idx = 0;
  while (start < dur) {
    const end = Math.min(dur, start + chunkSec);
    chunks.push({
      index: idx,
      startSec: Number(start.toFixed(3)),
      endSec: Number(end.toFixed(3)),
      overlapSamples: idx === 0 ? 0 : Math.round(overlapSec * sampleRate),
    });
    if (end >= dur) break;
    start += step;
    idx += 1;
  }
  return { sampleRate, chunkSec, overlapSec, chunks };
}

export function estimateStemSizes(durationSec, speakerCount = 2, format = 'wav') {
  const dur = Math.max(0, Number(durationSec) || 0);
  const stems = Math.max(1, Number(speakerCount) || 2) + 2; // original + speakers + ambience
  // 48 kHz stereo 16-bit PCM = 192,000 bytes/sec; 320 kbps MP3 = 40,000 bytes/sec; 96 kbps mono MP3 = 12,000 bytes/sec
  const bytesPerSec = format === 'mp3_preview' ? 12000 : format === 'mp3' ? 40000 : 192000;
  const perStemBytes = Math.round(dur * bytesPerSec);
  return {
    format,
    stemCount: stems,
    perStemMB: Number((perStemBytes / (1024 * 1024)).toFixed(2)),
    totalMB: Number(((perStemBytes * stems) / (1024 * 1024)).toFixed(2)),
  };
}
