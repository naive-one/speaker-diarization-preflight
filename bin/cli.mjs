#!/usr/bin/env node
import fs from 'node:fs';
import { parseRttm, summarizeDiarization } from '../src/rttm.mjs';
import { estimateStemSizes, planHannChunks } from '../src/chunk-planner.mjs';

const [cmd, arg1, arg2] = process.argv.slice(2);

if (cmd === 'analyze-rttm' && arg1) {
  const content = fs.readFileSync(arg1, 'utf8');
  const summary = summarizeDiarization(parseRttm(content));
  console.log(JSON.stringify(summary, null, 2));
} else if (cmd === 'plan-chunks' && arg1) {
  const plan = planHannChunks(Number(arg1), { sampleRate: arg2 ? Number(arg2) : 48000 });
  console.log(JSON.stringify(plan, null, 2));
} else if (cmd === 'estimate-stems' && arg1) {
  const est = estimateStemSizes(Number(arg1), arg2 ? Number(arg2) : 2, 'wav');
  console.log(JSON.stringify(est, null, 2));
} else {
  console.log(`speaker-diarization-preflight (MIT) — https://talksplit.com/
Usage:
  speaker-preflight analyze-rttm <file.rttm>
  speaker-preflight plan-chunks <durationSec> [sampleRate=48000]
  speaker-preflight estimate-stems <durationSec> [speakerCount=2]`);
}
