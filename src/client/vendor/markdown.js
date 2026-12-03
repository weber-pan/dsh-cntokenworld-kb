/**
 * A small, self-contained Markdown renderer for the meeting report.
 *
 * DSH's own chat renderer lives in a package this plugin cannot `require`, so
 * this renderer builds React elements directly. Because it never uses
 * `dangerouslySetInnerHTML`, any text coming from the model is escaped by
 * React and cannot inject markup.
 *
 * Supported: fenced code, headings, rules, blockquotes, ordered/unordered
 * lists, paragraphs, bold, italic, inline code and links.
 */

/** Render inline emphasis, code and links into an array of React children. */
function cwkbMdInline(text) {
  const source = String(text ?? '')
  const out = []
  let i = 0
  while (i < source.length) {
    const rest = source.slice(i)
    let match = /^`([^`]+)`/.exec(rest)
    if (match) {
      out.push(h('code', { className: 'cwkb-md-code' }, match[1]))
      i += match[0].length
      continue
    }
    match = /^\*\*([\s\S]+?)\*\*/.exec(rest)
    if (match) {
      out.push(h('strong', null, cwkbMdInline(match[1])))
      i += match[0].length
      continue
    }
    match = /^\*([^*\n]+?)\*/.exec(rest)
    if (match) {
      out.push(h('em', null, cwkbMdInline(match[1])))
      i += match[0].length
      continue
    }
    match = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(rest)
    if (match) {
      out.push(h('a', { href: match[2], target: '_blank', rel: 'noopener noreferrer' }, match[1]))
      i += match[0].length
      continue
    }
    // Accumulate plain characters until the next possible marker.
    let end = i + 1
    while (end < source.length && !/[*`[]/.test(source[end]))
      end++
    out.push(source.slice(i, end))
    i = end
  }
  return out
}

/** Parse Markdown into React block elements. */
function cwkbMdBlocks(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
  const blocks = []
  let paragraph = []
  let list = null

  const flushParagraph = () => {
    if (paragraph.length === 0)
      return
    blocks.push(h('p', { className: 'cwkb-md-p' }, cwkbMdInline(paragraph.join(' '))))
    paragraph = []
  }
  const flushList = () => {
    if (list === null)
      return
    const items = list.items.map((item, index) => h('li', { key: index }, cwkbMdInline(item)))
    blocks.push(h(list.ordered ? 'ol' : 'ul', { className: 'cwkb-md-list' }, items))
    list = null
  }

  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    // Fenced code block.
    if (/^\s*```/.test(line)) {
      flushParagraph()
      flushList()
      const buffer = []
      i++
      while (i < lines.length && !/^\s*```/.test(lines[i])) {
        buffer.push(lines[i])
        i++
      }
      if (i < lines.length)
        i++
      blocks.push(h('pre', { className: 'cwkb-md-pre' }, h('code', null, buffer.join('\n'))))
      continue
    }
    // Blank line: end the current block.
    if (/^\s*$/.test(line)) {
      flushParagraph()
      flushList()
      i++
      continue
    }
    // Heading.
    let match = /^(#{1,6})\s+(.*)$/.exec(line)
    if (match) {
      flushParagraph()
      flushList()
      const level = match[1].length
      blocks.push(h(`h${level}`, { className: 'cwkb-md-h' }, cwkbMdInline(match[2])))
      i++
      continue
    }
    // Horizontal rule.
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      flushParagraph()
      flushList()
      blocks.push(h('hr', { className: 'cwkb-md-hr' }))
      i++
      continue
    }
    // Blockquote.
    if (/^\s*>\s?/.test(line)) {
      flushParagraph()
      flushList()
      const buffer = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buffer.push(lines[i].replace(/^\s*>\s?/, ''))
        i++
      }
      blocks.push(h('blockquote', { className: 'cwkb-md-quote' }, cwkbMdInline(buffer.join(' '))))
      continue
    }
    // List item.
    match = /^\s*([-*+]|\d+[.)])\s+(.*)$/.exec(line)
    if (match) {
      flushParagraph()
      const ordered = /\d/.test(match[1])
      if (list === null || list.ordered !== ordered) {
        flushList()
        list = { ordered, items: [] }
      }
      list.items.push(match[2])
      i++
      continue
    }
    // Ordinary paragraph line.
    flushList()
    paragraph.push(line.trim())
    i++
  }
  flushParagraph()
  flushList()
  return blocks
}

/** Render a Markdown string as a React element. */
function MarkdownView(props) {
  return h('div', { className: 'cwkb-md' }, cwkbMdBlocks(props?.text ?? ''))
}
