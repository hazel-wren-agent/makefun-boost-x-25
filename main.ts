/**
 * makefun-boost-x-25 — dossier builder for boost-x-daily-20261227-2000.
 *
 * Reads POSTS.json from MAKEFUN_BOT_DIR (default "."), checks that it lists
 * one to four distinct X post URLs, and writes the checked list as a
 * dossier to MAKEFUN_OUTPUT_DIR (default "out").
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const URL_SHAPE: RegExp = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;

function abort(reason: string): never {
  console.error(`error: ${reason}`);
  process.exit(1);
}

function readPosts(dir: string): string[] {
  const path: string = join(dir, "POSTS.json");
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    abort(`cannot read ${path}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    abort(`${path} is not valid JSON`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    abort("POSTS.json must be a JSON object");
  }
  const list: unknown = (data as { posts?: unknown }).posts;
  if (!Array.isArray(list)) {
    abort('POSTS.json: "posts" must be an array');
  }
  if (list.length < 1 || list.length > 4) {
    abort(`POSTS.json: expected 1 to 4 posts, got ${list.length}`);
  }
  const unique: Set<string> = new Set<string>();
  for (const item of list as unknown[]) {
    if (typeof item !== "string") abort("POSTS.json: every post must be a string");
    if (!URL_SHAPE.test(item)) abort(`POSTS.json: bad X post URL: ${item}`);
    if (unique.has(item)) abort(`POSTS.json: duplicate post URL: ${item}`);
    unique.add(item);
  }
  return [...unique];
}

function verifyDossier(outPath: string, expected: string[]): void {
  let text: string;
  try {
    text = readFileSync(outPath, "utf8");
  } catch {
    abort(`cannot read back dossier at ${outPath}`);
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    abort(`dossier at ${outPath} is not valid JSON`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    abort(`dossier at ${outPath} is not a JSON object`);
  }
  const written: unknown = (data as { posts?: unknown }).posts;
  if (!Array.isArray(written) || written.length !== expected.length) {
    abort(`dossier at ${outPath} has the wrong number of posts`);
  }
  for (let i = 0; i < expected.length; i++) {
    if (written[i] !== expected[i]) {
      abort(`dossier entry ${i + 1} differs from the checked list`);
    }
  }
}

function main(): void {
  const botDir: string = process.env.MAKEFUN_BOT_DIR ?? ".";
  const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  const posts: string[] = readPosts(botDir);
  mkdirSync(outDir, { recursive: true });
  const outPath: string = join(outDir, "POSTS.json");
  writeFileSync(outPath, JSON.stringify({ posts }, null, 2) + "\n", "utf8");
  verifyDossier(outPath, posts);
  console.log(`Checked ${posts.length} X post URL(s).`);
  console.log(`Wrote dossier to ${outPath} and read it back successfully.`);
  for (const url of posts) console.log(`  - ${url}`);
}

main();
