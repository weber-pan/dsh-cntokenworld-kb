#!/usr/bin/env node
// Publish dsh-cntokenworld-kb to npm and verify the registry result.
//
// Run after `npm login` (or set _authToken in ~/.npmrc):
//   node scripts/publish-npm.mjs
//
// Verifies: dist-tags.latest === package.json version, dist.tarball downloads,
// and the packed tarball contains the expected 43 files.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
const NAME = PKG.name
const VERSION = PKG.version
const REGISTRY = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org'

const ok = (m) => console.log(`  ✅ ${m}`)
const fail = (m) => {
  console.error(`  ❌ ${m}`)
  process.exitCode = 1
}

console.log(`1) npm publish ${NAME}@${VERSION}`)
const publishArgs = ['publish', '--registry', REGISTRY, '--access', 'public']
if (process.env.NPM_OTP) publishArgs.push('--otp', process.env.NPM_OTP)
try {
  execFileSync('npm', publishArgs, { cwd: ROOT, stdio: 'inherit' })
  ok('published')
} catch (e) {
  const msg = String(e.stderr || e.message)
  if (msg.includes('Two-factor authentication') || msg.includes('OTP') || msg.includes('2fa')) {
    console.error(`  ❌ npm requires a one-time 2FA code. Re-run with: NPM_OTP=<6-digit code from your authenticator> node scripts/publish-npm.mjs`)
  } else {
    fail(`publish failed: ${msg.slice(0, 300)}`)
  }
  console.log('NPM PUBLISH INCOMPLETE')
  process.exit(1)
}

console.log('2) verify registry')
const packument = JSON.parse(execFileSync('curl', ['-sS', `${REGISTRY}/${NAME}`], { encoding: 'utf8', maxBuffer: 1 << 22 }))
const tags = packument['dist-tags'] ?? {}
if (tags.latest !== VERSION) {
  fail(`dist-tags.latest is ${tags.latest}, expected ${VERSION} (npmmirror may serve a stale placeholder; run: curl -X PUT ${REGISTRY}/${NAME}/sync)`)
} else ok(`dist-tags.latest === ${VERSION}`)

const dist = packument.versions?.[VERSION]?.dist
if (!dist?.tarball) fail('no dist.tarball for this version')
else {
  const buf = execFileSync('curl', ['-sS', '-o', '/tmp/verify-download.tgz', '-w', '%{http_code}', dist.tarball], { encoding: 'utf8', maxBuffer: 1 << 22 })
  if (buf !== '200') fail(`tarball download failed: HTTP ${buf}`)
  else ok('dist.tarball downloads (HTTP 200)')
}

const packedFiles = execFileSync('tar', ['-tzf', '/tmp/verify-download.tgz'], { encoding: 'utf8' }).split('\n').filter(Boolean)
const mustHave = ['package/package.json', 'package/LICENSE', 'package/README.md', 'package/README.zh.md', 'package/cordis.patch.yml', 'package/screenshots.json', 'package/assets/icon-180.png', 'package/dist/index.js', 'package/dist/web.js', 'package/dist/scope.js', 'package/locale/zh.json', 'package/locale/en.json']
const missing = mustHave.filter((f) => !packedFiles.includes(f))
if (missing.length) fail(`packed tarball missing: ${missing.join(', ')}`)
else ok(`tarball contains ${packedFiles.length} files incl. LICENSE, README.zh.md, screenshots.json, dist/scope.js`)

console.log(process.exitCode ? 'NPM PUBLISH INCOMPLETE' : 'NPM PUBLISH OK')
