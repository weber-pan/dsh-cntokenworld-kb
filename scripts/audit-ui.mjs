#!/usr/bin/env node
/**
 * Audit the panel's own UI: icons that the set does not have, and class names
 * that no stylesheet defines.
 *
 * The panel is plain DOM classes, so nothing stops a rename in one file from
 * leaving another file styling nothing. This script reads the sources and
 * reports both mistakes, so they are found by the machine instead of by a user
 * looking at an unstyled box.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const sourceDir = join(root, 'src', 'client')

const files = readdirSync(sourceDir).filter(n => n.endsWith('.js') && !n.startsWith('vendor'))
const read = name => readFileSync(join(sourceDir, name), 'utf8')

const all = files.map(read).join('\n')

/* 1. Icons the set does not have. */
const iconKeys = new Set(
  [...read('05-icons.js').matchAll(/^\s{2}([a-zA-Z0-9]+):\s*\[\[/gm)].map(m => m[1]),
)
const used = new Map()
for (const m of all.matchAll(/Icon\s*,\s*\{([^}]*)\}/g)) {
  const name = m[1].match(/name:\s*'([^']+)'/)?.[1]
  if (name) used.set(name, (used.get(name) ?? 0) + 1)
}
for (const m of all.matchAll(/name:\s*'([a-zA-Z0-9]+)'\s*,\s*size:/g)) {
  const name = m[1]
  if (name) used.set(name, (used.get(name) ?? 0) + 1)
}
const missingIcons = [...used.keys()].filter(n => !iconKeys.has(n)).sort()

/* 2. Class names no stylesheet defines. */
const css = ['00-shared.js', '01-styles.js', '02-design.js', '03-refine.js', '15-docs.js', '16-chunks.js', '26-faq.js', '30-wiki.js', '35-kb-settings.js', '40-scope.js', '45-meeting.js']
  .map(read).join('\n')
const defined = new Set([...css.matchAll(/\.(cwkb-[a-z0-9-]+)/gi)].map(m => m[1]))

const usedClasses = new Map()
for (const m of all.matchAll(/className:\s*'([^']*)'/g)) {
  for (const c of m[1].split(/\s+/)) if (c.startsWith('cwkb-')) usedClasses.set(c, (usedClasses.get(c) ?? 0) + 1)
}
for (const m of all.matchAll(/className:\s*`([^`]*)`/g)) {
  for (const c of m[1].split(/[\s${}]+/)) if (c.startsWith('cwkb-')) usedClasses.set(c, (usedClasses.get(c) ?? 0) + 1)
}
const undefinedClasses = [...usedClasses.keys()].filter(c => !defined.has(c)).sort()

/* 3. Text glyphs used as structural icons. */
const glyphs = []
for (const m of all.matchAll(/'([☰▾▸▴◀▶●○◆■□✓✕＋－]+)'/g)) glyphs.push(m[1])

/* 4. Interactive elements that are not buttons. */
const divClicks = [...all.matchAll(/h\('div'\s*,\s*\{\s*([^}]*)onClick/g)].length

const report = {
  iconsUsed: used.size,
  missingIcons,
  classesUsed: usedClasses.size,
  undefinedClasses,
  glyphs: [...new Set(glyphs)],
  divOnClick: divClicks,
}
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
