/**
 * Zero-dependency NIST RTTM parser & cross-talk overlap analyzer.
 * Reference implementation for TalkSplit multi-speaker separation pipelines.
 */

export function parseRttm(text) {
  const segments = [];
  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const parts = line.split(/\s+/);
    if (parts[0] !== 'SPEAKER' || parts.length < 8) continue;
    const startSec = Number(parts[3]);
    const durationSec = Number(parts[4]);
    const speaker = parts[7];
    if (!Number.isFinite(startSec) || !Number.isFinite(durationSec) || durationSec <= 0) continue;
    segments.push({
      fileId: parts[1],
      channel: Number(parts[2]) || 1,
      startSec: Number(startSec.toFixed(4)),
      endSec: Number((startSec + durationSec).toFixed(4)),
      durationSec: Number(durationSec.toFixed(4)),
      speaker,
    });
  }
  segments.sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec);
  return segments;
}

export function detectOverlaps(segments, options = {}) {
  const padSec = Number.isFinite(options.padSec) ? options.padSec : 0.06;
  const minOverlapSec = Number.isFinite(options.minOverlapSec) ? options.minOverlapSec : 0.15;
  const maxDurationSec = Number.isFinite(options.maxDurationSec) ? options.maxDurationSec : Infinity;

  const raw = [];
  for (let i = 0; i < segments.length; i += 1) {
    const a = segments[i];
    for (let j = i + 1; j < segments.length; j += 1) {
      const b = segments[j];
      if (b.startSec >= a.endSec) break;
      if (a.speaker === b.speaker) continue;
      const start = Math.max(a.startSec, b.startSec);
      const end = Math.min(a.endSec, b.endSec);
      if (end - start >= minOverlapSec) {
        raw.push({
          startSec: Math.max(0, start - padSec),
          endSec: Math.min(maxDurationSec, end + padSec),
          speakers: [a.speaker, b.speaker].sort(),
        });
      }
    }
  }
  if (raw.length === 0) return [];
  raw.sort((x, y) => x.startSec - y.startSec);
  const merged = [raw[0]];
  for (let i = 1; i < raw.length; i += 1) {
    const prev = merged[merged.length - 1];
    const curr = raw[i];
    if (curr.startSec <= prev.endSec) {
      prev.endSec = Math.max(prev.endSec, curr.endSec);
      prev.speakers = Array.from(new Set([...prev.speakers, ...curr.speakers])).sort();
    } else {
      merged.push(curr);
    }
  }
  return merged.map((ov) => ({
    startSec: Number(ov.startSec.toFixed(3)),
    endSec: Number(ov.endSec.toFixed(3)),
    durationSec: Number((ov.endSec - ov.startSec).toFixed(3)),
    speakers: ov.speakers,
  }));
}

export function summarizeDiarization(segments, options = {}) {
  const speakerTalkSec = {};
  let maxEndSec = 0;
  for (const seg of segments) {
    speakerTalkSec[seg.speaker] = Number(((speakerTalkSec[seg.speaker] || 0) + seg.durationSec).toFixed(3));
    if (seg.endSec > maxEndSec) maxEndSec = seg.endSec;
  }
  const overlaps = detectOverlaps(segments, { ...options, maxDurationSec: maxEndSec || Infinity });
  const totalOverlapSec = Number(overlaps.reduce((acc, ov) => acc + ov.durationSec, 0).toFixed(3));
  const crossTalkRatio = maxEndSec > 0 ? Number((totalOverlapSec / maxEndSec).toFixed(4)) : 0;
  return {
    speakerCount: Object.keys(speakerTalkSec).length,
    segmentCount: segments.length,
    totalDurationSec: Number(maxEndSec.toFixed(3)),
    overlapCount: overlaps.length,
    totalOverlapSec,
    crossTalkRatio,
    speakerTalkSec,
    overlaps,
  };
}
