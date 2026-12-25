import assert from 'node:assert/strict';
import test from 'node:test';
import { parseRttm, detectOverlaps, summarizeDiarization } from '../src/rttm.mjs';
import { planHannChunks, estimateStemSizes } from '../src/chunk-planner.mjs';

const SAMPLE_RTTM = `
SPEAKER ep01 1 0.500 5.000 <NA> <NA> SPEAKER_00 <NA> <NA>
SPEAKER ep01 1 4.200 4.500 <NA> <NA> SPEAKER_01 <NA> <NA>
SPEAKER ep01 1 8.400 3.600 <NA> <NA> SPEAKER_00 <NA> <NA>
`;

test('parseRttm extracts sorted speaker turns', () => {
  const segs = parseRttm(SAMPLE_RTTM);
  assert.equal(segs.length, 3);
  assert.equal(segs[0].speaker, 'SPEAKER_00');
  assert.equal(segs[1].startSec, 4.2);
});

test('detectOverlaps finds padded cross-talk intervals', () => {
  const segs = parseRttm(SAMPLE_RTTM);
  const ovs = detectOverlaps(segs, { padSec: 0.06, minOverlapSec: 0.15 });
  assert.equal(ovs.length, 2);
  assert.equal(ovs[0].startSec, 4.14);
  assert.equal(ovs[0].endSec, 5.56);
});

test('summarizeDiarization calculates cross-talk ratio', () => {
  const summary = summarizeDiarization(parseRttm(SAMPLE_RTTM));
  assert.equal(summary.speakerCount, 2);
  assert.equal(summary.overlapCount, 2);
  assert.ok(summary.crossTalkRatio > 0.1);
});

test('planHannChunks covers 1-hour recording with 4s overlaps', () => {
  const plan = planHannChunks(3600, { chunkSec: 300, overlapSec: 4, sampleRate: 48000 });
  assert.equal(plan.chunks.length, 13);
  assert.equal(plan.chunks[0].startSec, 0);
  assert.equal(plan.chunks[plan.chunks.length - 1].endSec, 3600);
  assert.equal(plan.chunks[1].overlapSamples, 192000);
});

test('planHannChunks keeps <=5m audio in single chunk', () => {
  const plan = planHannChunks(45);
  assert.equal(plan.chunks.length, 1);
  assert.equal(plan.chunks[0].overlapSamples, 0);
});

test('estimateStemSizes scales linearly with speaker count', () => {
  const est = estimateStemSizes(600, 2, 'wav');
  assert.equal(est.stemCount, 4);
  assert.ok(est.perStemMB > 100);
});
