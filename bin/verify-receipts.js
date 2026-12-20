#!/usr/bin/env node
import { open } from 'node:fs/promises';
import { TextDecoder } from 'node:util';
import { verifyOffline } from '../src/verifier/offline.js';

const limit = 256 * 1024;
async function readJson(path) {
  const file = await open(path, 'r');
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > limit) throw new Error('invalid input file');
    const buffer = Buffer.alloc(limit + 1);
    let size = 0;
    while (size < buffer.length) {
      const { bytesRead } = await file.read(buffer, size, buffer.length - size);
      if (!bytesRead) break;
      size += bytesRead;
    }
    if (size > limit) throw new Error('input too large');
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, size)));
  } finally {
    await file.close();
  }
}

const args = process.argv.slice(2);
const usage = 'Usage: node bin/verify-receipts.js REQUIREMENT.json OBSERVATIONS.json';
if (args.length === 1 && args[0] === '--help') {
  console.log(usage);
} else {
  let output;
  if (args.length !== 2 || args.some((arg) => arg.startsWith('-'))) {
    output = { verdict: 'UNPROVEN', reason: usage };
    process.exitCode = 2;
  } else {
    try {
      output = verifyOffline(await readJson(args[0]), await readJson(args[1]));
      process.exitCode = output.verdict === 'PROVEN' ? 0 : 1;
    } catch {
      output = { verdict: 'UNPROVEN', reason: 'could not read bounded JSON input' };
      process.exitCode = 2;
    }
  }
  console.log(JSON.stringify(output));
}
