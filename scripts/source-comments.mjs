import { parse as parseSvelte } from 'svelte/compiler'
import { parse as parseHTML } from 'parse5'
import postcss from 'postcss'
import ts from 'typescript'

function commentOffsets(text, file) {
  const offsets = []
  const css = (source, start = 0) => {
    postcss.parse(source).walkComments(node => offsets.push(start + node.source.start.offset))
  }

  if (file.endsWith('.css')) {
    css(text)
  } else if (file.endsWith('.svelte')) {
    const root = parseSvelte(text, { modern: true })
    for (const comment of root.comments) offsets.push(comment.start)
    if (root.css) css(root.css.content.styles, root.css.content.start)
    const visit = node => {
      if (node.type === 'Comment') offsets.push(node.start)
      for (const value of Object.values(node)) {
        if (value && typeof value === 'object') visit(value)
      }
    }
    visit(root.fragment)
  } else if (file.endsWith('.html')) {
    const visit = node => {
      if (node.nodeName === '#comment') offsets.push(node.sourceCodeLocation.startOffset)
      for (const child of node.childNodes ?? []) visit(child)
      if (node.content) visit(node.content)
    }
    visit(parseHTML(text, { sourceCodeLocationInfo: true }))
  } else {
    const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.Standard, text)
    for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
      if (kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia) {
        offsets.push(scanner.getTokenPos())
      }
    }
  }
  return offsets
}

export default {
  preprocess(text, filename) {
    const positions = commentOffsets(text, filename)
    return positions.map(start => text.slice(0, start).replace(/[^\r\n]/g, ' ') + '/**/')
  },
  postprocess(groups) {
    return groups.flat()
  }
}
