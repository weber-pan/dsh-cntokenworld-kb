#!/usr/bin/env node
// One-shot GitHub publisher for dsh-cntokenworld-kb.
//
// Run AFTER the user swaps in a writable token:
//   GH_TOKEN=<fine-grained or classic PAT> node scripts/publish-release.mjs
// (reads ~/.dsh/.gh-token when GH_TOKEN is unset; that file must hold the
//  new token, not the read-only one.)
//
// Does: push main -> set repo description + `dsh-plugin` topic ->
// tag vX.Y.Z (from package.json) -> GitHub Release with the packed .tgz asset.
// Idempotent: re-running after a partial success skips steps already done.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
const PKG_VERSION = PKG.version
const REPO = 'weber-pan/dsh-cntokenworld-kb'
const TAG = `v${PKG_VERSION}`
const TOPIC = 'dsh-plugin'
const DESCRIPTION =
  'CntokenWorld knowledge base for DeepSeek Harness: sidebar workbench for documents, wiki, link graph and gallery, plus read-only retrieval, read-document and cited Q&A tools. Service address and API key are configured in the plugin settings section.'

const token = process.env.GH_TOKEN ?? fs.readFileSync(path.join(os.homedir(), '.dsh/.gh-token'), 'utf8').trim()
if (!token || !(token.startsWith('github_pat_') || token.startsWith('ghp_') || /^[0-9a-f]{40}$/.test(token))) {
  console.error('no usable GitHub token: set GH_TOKEN or fix ~/.dsh/.gh-token')
  process.exit(1)
}
if (token.startsWith('github_pat_11AS4YA5Y0mXM2oWZRtP8G') || token.startsWith('github_pat_11AS4YA5Y0AlZSG9oInWnl')) {
  console.error('refusing to run: ~/.dsh/.gh-token still holds one of the earlier read-only tokens. Generate a writable one first.')
  process.exit(1)
}

const api = (method, p, body) => {
  const raw = execFileSync('curl', ['-sS', '-X', method, '-H', `Authorization: Bearer ${token}`, '-H', 'Accept: application/vnd.github+json', ...(body ? ['-d', JSON.stringify(body)] : []), `https://api.github.com/${p}`], { encoding: 'utf8', maxBuffer: 1 << 24 })
  try {
    return JSON.parse(raw)
  } catch {
    throw new Error(`GitHub API ${method} ${p} returned non-JSON: ${raw.slice(0, 200)}`)
  }
}

const ok = (m) => console.log(`  ✅ ${m}`)
const fail = (m) => {
  console.error(`  ❌ ${m}`)
  process.exitCode = 1
}
const die = (m) => {
  console.error(`  ❌ ${m}`)
  process.exit(1)
}

// 1) push main
console.log('1) push main to GitHub')
try {
  // Embed the token in the push URL so git never prompts and never falls
  // back to a keychain entry that may hold an older read-only token.
  execFileSync('git', ['-c', 'credential.helper=', 'push', `https://x-access-token:${token}@github.com/${REPO}.git`, 'main'], { cwd: ROOT, stdio: 'inherit', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
  ok('main pushed')
} catch (e) {
  die(`push failed: ${String(e.stderr || e.message).slice(0, 200)} — the token likely lacks write permission`)
}

// 2) topics + description
console.log('2) set description and topic')
const topics = api('GET', `repos/${REPO}/topics`)
if (!topics.names?.includes(TOPIC)) {
  api('PUT', `repos/${REPO}/topics`, { names: [...new Set([...(topics.names ?? []), TOPIC])] })
  ok(`topic ${TOPIC} added`)
} else ok(`topic ${TOPIC} already set`)
const repo = api('GET', `repos/${REPO}`)
if (repo.description !== DESCRIPTION) {
  api('PATCH', `repos/${REPO}`, { description: DESCRIPTION })
  ok('description set')
} else ok('description already set')

// 3) tag vX.Y.Z
console.log('3) tag ' + TAG)
const tagRef = api('GET', `repos/${REPO}/git/refs/tags/${TAG}`)
if (tagRef.object) {
  ok('tag already exists')
} else {
  const headSha = api('GET', `repos/${REPO}/git/refs/heads/main`).object.sha
  api('POST', `repos/${REPO}/git/refs`, { ref: `refs/tags/${TAG}`, sha: headSha })
  ok('tag created')
}

// 4) release + asset
console.log('4) release ' + TAG)
const releases = api('GET', `repos/${REPO}/releases`)
const existing = releases.find((r) => r.tag_name === TAG)
let relId
if (existing) {
  ok('release already exists')
  relId = existing.id
} else {
  const rel = api('POST', `repos/${REPO}/releases`, {
    tag_name: TAG,
    name: TAG,
    body: 'First release of dsh-cntokenworld-kb.\n\nInstall from npm: `dsh plugin --profile <profile> add dsh-cntokenworld-kb`\n\nConfigure your knowledge base service address and API key under **Settings → Knowledge base settings**.',
    prerelease: false,
  })
  ok(`release created (${rel.html_url})`)
  relId = rel.id
}
const asset = `dsh-cntokenworld-kb-${TAG.slice(1)}.tgz`
const packed = path.join('/tmp', asset)
execFileSync('npm', ['pack', '--pack-destination', '/tmp'], { cwd: ROOT, stdio: 'inherit' })
if (!fs.existsSync(packed)) die('npm pack produced no tarball')
const assets = api('GET', `repos/${REPO}/releases/${relId}/assets`)
if (!assets.some((a) => a.name === asset)) {
  execFileSync('curl', ['-sS', '-X', 'POST', '-H', `Authorization: Bearer ${token}`, '-H', 'Content-Type: application/gzip', '--data-binary', `@${packed}`, `https://uploads.github.com/repos/${REPO}/releases/${relId}/assets?name=${asset}`], { stdio: 'inherit' })
  ok('tarball uploaded')
} else ok('tarball already attached')

// 5) verify
console.log('5) verify')
const finalRepo = api('GET', `repos/${REPO}`)
const finalTopics = api('GET', `repos/${REPO}/topics`).names ?? []
const finalRel = api('GET', `repos/${REPO}/releases/tags/${TAG}`)
const assetOk = finalRel.assets.some((a) => a.name === asset && a.state === 'uploaded')
console.log(`   description: ${finalRepo.description ? 'set' : 'MISSING'}`)
console.log(`   topics: ${finalTopics.join(', ')}`)
console.log(`   release ${TAG}: ${finalRel.html_url ? 'ok' : 'MISSING'}; asset: ${assetOk ? 'ok' : 'MISSING'}`)
if (!finalRepo.description || !finalTopics.includes(TOPIC) || !finalRel.html_url || !assetOk) fail('verification found missing pieces')
console.log(process.exitCode ? 'GITHUB PUBLISH INCOMPLETE' : 'GITHUB PUBLISH OK')
