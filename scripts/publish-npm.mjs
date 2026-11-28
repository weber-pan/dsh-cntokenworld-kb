#!/usr/bin/env node
// Publish dsh-cntokenworld-kb to npm and verify the registry result.
//
// Direct publish (needs a token that may publish):
//   node scripts/publish-npm.mjs
//   NPM_OTP=<6-digit code> node scripts/publish-npm.mjs
//
// Staged publish (staging never prompts for 2FA; a maintainer approves later):
//   node scripts/publish-npm.mjs --stage
//   npm stage approve <stage-id> --otp <6-digit code>      # or approve on npmjs.com
//
// Verifies: dist-tags.latest === package.json version, dist.tarball downloads,
// and the packed tarball contains the expected files.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
const NAME = PKG.name
const VERSION = PKG.version
const REGISTRY = process.env.NPM_REGISTRY ?? 'https://registry.npmjs.org'
const STAGE = process.argv.includes('--stage')

// npm expects credentials in an npmrc. Keep the token out of the user's global
// ~/.npmrc: when NPM_TOKEN is set we write a private userconfig file instead.
const npmUserConfig = (() => {
  const token = process.env.NPM_TOKEN?.trim()
  if (!token) return []
  const file = path.join('/tmp', `dsh-npmrc-${process.pid}`)
  fs.writeFileSync(file, `registry=${REGISTRY}\n//registry.npmjs.org/:_authToken=${token}\n`, { mode: 0o600 })
  return ['--userconfig', file]
})()

const ok = (m) => console.log(`  ✅ ${m}`)
const fail = (m) => {
  console.error(`  ❌ ${m}`)
  process.exitCode = 1
}

if (STAGE) {
  console.log(`1) npm stage publish ${NAME}@${VERSION}`)
  try {
    execFileSync('npm', ['stage', 'publish', '--registry', REGISTRY, '--access', 'public', ...npmUserConfig], { cwd: ROOT, stdio: 'inherit' })
    ok('staged (not public yet)')
  } catch (e) {
    fail(`stage failed: ${String(e.stderr || e.message).slice(0, 300)}`)
    console.log('NPM PUBLISH INCOMPLETE')
    process.exit(1)
  }
  console.log('2) staged versions')
  try {
    const list = execFileSync('npm', ['stage', 'list', '--json', '--registry', REGISTRY, ...npmUserConfig], { encoding: 'utf8', maxBuffer: 1 << 22 })
    const items = JSON.parse(list)
    for (const item of items) {
      if (item.name === NAME) console.log(`   stage-id: ${item.id ?? item.stageId ?? JSON.stringify(item)}`)
    }
  } catch (e) {
    console.log(`   (could not read stage list: ${String(e.stderr || e.message).slice(0, 160)})`)
  }
  console.log('   approve with: npm stage approve <stage-id> --otp <6-digit code>')
  console.log('   or approve on https://www.npmjs.com -> Staged Packages -> Approve (asks for 2FA)')
  console.log('NPM PUBLISH STAGED — approve to finish')
  process.exit(0)
}

console.log(`1) npm publish ${NAME}@${VERSION}`)
const publishArgs = ['publish', '--registry', REGISTRY, '--access', 'public', ...npmUserConfig]
if (process.env.NPM_OTP) publishArgs.push('--otp', process.env.NPM_OTP)
try {
  execFileSync('npm', publishArgs, { cwd: ROOT, stdio: 'inherit' })
  ok('published')
} catch (e) {
  const msg = String(e.stderr || e.message)
  if (msg.includes('Two-factor authentication') || msg.includes('OTP') || msg.includes('2fa')) {
    console.error(`  ❌ npm requires a one-time 2FA code. Re-run with: NPM_OTP=<6-digit code from your authenticator> node scripts/publish-npm.mjs`)
    console.error(`     (or stage it instead — staging never asks for 2FA: node scripts/publish-npm.mjs --stage)`)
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
