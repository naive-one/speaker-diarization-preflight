#!/usr/bin/env node
import readline from 'node:readline';
import { parseRttm, summarizeDiarization } from '../src/rttm.mjs';
import { estimateStemSizes, planHannChunks } from '../src/chunk-planner.mjs';

const SERVER_INFO = {
  name: 'speaker-diarization-preflight',
  version: '1.0.0',
};

const TOOLS = [
  {
    name: 'analyze_rttm_overlaps',
    description: 'Parse a NIST RTTM speaker diarization timeline and compute speaker talk times, cross-talk overlap spans, and overlap ratio.',
    inputSchema: {
      type: 'object',
      properties: {
        rttmText: { type: 'string', description: 'Raw NIST RTTM text content.' },
        padSec: { type: 'number', description: 'Overlap stitch padding in seconds (default 0.06).' },
        minOverlapSec: { type: 'number', description: 'Minimum overlap duration in seconds (default 0.15).' },
      },
      required: ['rttmText'],
    },
  },
  {
    name: 'plan_hann_chunks',
    description: 'Compute complementary Hann overlap-add chunk boundaries (default 300s chunks, 4s overlap) for long-form 48 kHz vocal separation.',
    inputSchema: {
      type: 'object',
      properties: {
        totalDurationSec: { type: 'number', description: 'Recording length in seconds.' },
        chunkSec: { type: 'number', description: 'Window size in seconds (default 300).' },
        overlapSec: { type: 'number', description: 'Crossfade overlap in seconds (default 4).' },
        sampleRate: { type: 'number', description: 'Audio sample rate in Hz (default 48000).' },
      },
      required: ['totalDurationSec'],
    },
  },
  {
    name: 'estimate_stem_export_sizes',
    description: 'Estimate per-stem and total multi-track export sizes for WAV 48kHz, MP3 320k, or 96k preview stems.',
    inputSchema: {
      type: 'object',
      properties: {
        durationSec: { type: 'number' },
        speakerCount: { type: 'number' },
        format: { type: 'string', enum: ['wav', 'mp3', 'mp3_preview'] },
      },
      required: ['durationSec'],
    },
  },
];

function send(msg) {
  process.stdout.write(`${JSON.stringify(msg)}\n`);
}

function handleRequest(req) {
  const { id, method, params } = req;
  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    });
  }
  if (method === 'notifications/initialized') return;
  if (method === 'tools/list') {
    return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  }
  if (method === 'tools/call') {
    try {
      const name = params?.name;
      const args = params?.arguments ?? {};
      let result;
      if (name === 'analyze_rttm_overlaps') {
        result = summarizeDiarization(parseRttm(args.rttmText ?? ''), args);
      } else if (name === 'plan_hann_chunks') {
        result = planHannChunks(args.totalDurationSec, args);
      } else if (name === 'estimate_stem_export_sizes') {
        result = estimateStemSizes(args.durationSec, args.speakerCount, args.format);
      } else {
        return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } });
      }
      return send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] },
      });
    } catch (err) {
      return send({
        jsonrpc: '2.0',
        id,
        result: { isError: true, content: [{ type: 'text', text: String(err?.message || err) }] },
      });
    }
  }
  if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handleRequest(JSON.parse(trimmed));
  } catch {
    // ignore malformed lines
  }
});
