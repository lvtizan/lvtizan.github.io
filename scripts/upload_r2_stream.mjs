#!/usr/bin/env node
/**
 * Zero-dependency parallel uploader for Cloudflare R2 (S3-compatible SigV4).
 * Uploads /Users/kp/Code/endoscope/promo-film-yoyant/web-stream/{zh,en} -> veinscope/{zh,en}/
 * with proper HLS MIME types, immutable segment caching, and optional bucket CORS setup.
 *
 * Required env vars:
 *   R2_ACCOUNT_ID
 *   R2_ACCESS_KEY_ID
 *   R2_SECRET_ACCESS_KEY
 *   R2_BUCKET (default: yoyant-media)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const ACCESS_KEY = process.env.R2_ACCESS_KEY_ID;
const SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY;
const BUCKET = process.env.R2_BUCKET || 'yoyant-media';
const SRC_ROOT = process.env.STREAM_ROOT || '/Users/kp/Code/endoscope/promo-film-yoyant/web-stream';
const PREFIX = process.env.R2_PREFIX || 'veinscope';
const CONCURRENCY = Number(process.env.CONCURRENCY || 8);

if (!ACCOUNT_ID || !ACCESS_KEY || !SECRET_KEY) {
  console.error('Missing R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY');
  process.exit(1);
}

const HOST = `${ACCOUNT_ID}.r2.cloudflarestorage.com`;
const ENDPOINT = `https://${HOST}`;
const REGION = 'auto';
const SERVICE = 's3';

const sha256Hex = (data) => crypto.createHash('sha256').update(data).digest('hex');
const hmac = (key, data) => crypto.createHmac('sha256', key).update(data).digest();

function encodeKeyPath(key) {
  return key.split('/').map(encodeURIComponent).join('/');
}

function signRequest({ method, canonicalUri, query = '', headers = {}, payloadHash = 'UNSIGNED-PAYLOAD' }) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);

  const lowerHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    lowerHeaders[k.toLowerCase()] = String(v).trim();
  }
  lowerHeaders['host'] = HOST;
  lowerHeaders['x-amz-date'] = amzDate;
  lowerHeaders['x-amz-content-sha256'] = payloadHash;

  const sortedKeys = Object.keys(lowerHeaders).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${lowerHeaders[k]}\n`).join('');
  const signedHeaders = sortedKeys.join(';');

  const canonicalRequest = [
    method,
    canonicalUri,
    query,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const kDate = hmac(`AWS4${SECRET_KEY}`, dateStamp);
  const kRegion = hmac(kDate, REGION);
  const kService = hmac(kRegion, SERVICE);
  const kSigning = hmac(kService, 'aws4_request');
  const signature = crypto.createHmac('sha256', kSigning).update(stringToSign).digest('hex');

  return {
    ...lowerHeaders,
    authorization: `AWS4-HMAC-SHA256 Credential=${ACCESS_KEY}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
}

function mimeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.m3u8') return 'application/vnd.apple.mpegurl; charset=utf-8';
  if (ext === '.m4s') return 'video/iso.segment';
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.json') return 'application/json; charset=utf-8';
  return 'application/octet-stream';
}

function cacheFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const base = path.basename(filePath).toLowerCase();
  if (ext === '.m4s' || base === 'init.mp4') return 'public, max-age=31536000, immutable';
  if (ext === '.m3u8') return 'public, max-age=300';
  return 'public, max-age=86400';
}

function walkFiles(dir, rel = '') {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    const nextRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, nextRel));
    } else if (entry.isFile()) {
      results.push({ full, rel: nextRel, size: fs.statSync(full).size });
    }
  }
  return results;
}

async function setBucketCors() {
  const corsXml = `<?xml version="1.0" encoding="UTF-8"?>
<CORSConfiguration xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
  <CORSRule>
    <AllowedOrigin>https://yoyant.com</AllowedOrigin>
    <AllowedOrigin>https://www.yoyant.com</AllowedOrigin>
    <AllowedOrigin>http://8.138.243.8</AllowedOrigin>
    <AllowedOrigin>http://127.0.0.1:4188</AllowedOrigin>
    <AllowedOrigin>http://localhost:4188</AllowedOrigin>
    <AllowedMethod>GET</AllowedMethod>
    <AllowedMethod>HEAD</AllowedMethod>
    <AllowedHeader>*</AllowedHeader>
    <ExposeHeader>Content-Length</ExposeHeader>
    <ExposeHeader>Content-Range</ExposeHeader>
    <ExposeHeader>Accept-Ranges</ExposeHeader>
    <ExposeHeader>ETag</ExposeHeader>
    <MaxAgeSeconds>86400</MaxAgeSeconds>
  </CORSRule>
</CORSConfiguration>`;
  const body = Buffer.from(corsXml, 'utf8');
  const contentMd5 = crypto.createHash('md5').update(body).digest('base64');
  const payloadHash = sha256Hex(body);
  const canonicalUri = `/${BUCKET}`;
  const headers = signRequest({
    method: 'PUT',
    canonicalUri,
    query: 'cors=',
    headers: {
      'content-type': 'application/xml',
      'content-md5': contentMd5,
      'content-length': String(body.length),
    },
    payloadHash,
  });
  const res = await fetch(`${ENDPOINT}${canonicalUri}?cors=`, {
    method: 'PUT',
    headers,
    body,
  });
  if (!res.ok) {
    console.warn(`CORS PUT returned ${res.status}: ${await res.text()}`);
  } else {
    console.log('✓ Bucket CORS configured for yoyant.com + www.yoyant.com');
  }
}

async function headMatches(key, expectedSize) {
  const canonicalUri = `/${BUCKET}/${encodeKeyPath(key)}`;
  const headers = signRequest({ method: 'HEAD', canonicalUri });
  const res = await fetch(`${ENDPOINT}${canonicalUri}`, { method: 'HEAD', headers });
  if (!res.ok) return false;
  return Number(res.headers.get('content-length') || -1) === expectedSize;
}

async function uploadOne(item) {
  const key = `${PREFIX}/${item.rel}`;
  if (await headMatches(key, item.size)) {
    return { key, skipped: true, size: item.size };
  }
  const body = fs.readFileSync(item.full);
  const canonicalUri = `/${BUCKET}/${encodeKeyPath(key)}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const headers = signRequest({
      method: 'PUT',
      canonicalUri,
      headers: {
        'content-type': mimeFor(item.full),
        'cache-control': cacheFor(item.full),
        'content-length': String(body.length),
      },
      payloadHash: 'UNSIGNED-PAYLOAD',
    });
    const res = await fetch(`${ENDPOINT}${canonicalUri}`, {
      method: 'PUT',
      headers,
      body,
    });
    if (res.ok) return { key, skipped: false, size: item.size };
    const text = await res.text();
    if (attempt === 3) throw new Error(`PUT ${key} failed (${res.status}): ${text}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
}

async function main() {
  const files = walkFiles(SRC_ROOT);
  const totalBytes = files.reduce((a, b) => a + b.size, 0);
  console.log(`Found ${files.length} files (${(totalBytes / 1024 / 1024).toFixed(1)} MB) -> s3://${BUCKET}/${PREFIX}/`);
  await setBucketCors();

  let done = 0;
  let uploadedBytes = 0;
  let skipped = 0;
  let idx = 0;

  async function worker() {
    while (idx < files.length) {
      const current = files[idx++];
      const res = await uploadOne(current);
      done++;
      uploadedBytes += res.size;
      if (res.skipped) skipped++;
      if (done % 20 === 0 || done === files.length) {
        const pct = ((uploadedBytes / totalBytes) * 100).toFixed(1);
        console.log(`  [${done}/${files.length}] ${pct}% (skipped ${skipped})`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`✅ Upload complete! ${files.length} files verified on bucket "${BUCKET}".`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
