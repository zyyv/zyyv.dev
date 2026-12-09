import { compile, parse, postprocess, preprocess } from 'micromark'
import { gfm, gfmHtml } from 'micromark-extension-gfm'
import { parseFragment, serialize } from 'parse5'
import type { DefaultTreeAdapterTypes } from 'parse5'
import type { Moment } from '#shared/types/moment'

function addLinkSounds(node: DefaultTreeAdapterTypes.ChildNode) {
  if (!('tagName' in node)) return
  if (node.tagName === 'a') node.attrs.push({ name: 'data-cuelume-hover', value: 'tick' })
  node.childNodes.forEach(addLinkSounds)
}

export function withMomentPreview(moment: Moment): Moment {
  if (!moment.body || moment.preview?.inlineHtml !== undefined) return moment
  const events = postprocess(
    parse({ extensions: [gfm()] })
      .document()
      .write(preprocess()(moment.body, undefined, true)),
  )
  const { childNodes } = parseFragment(compile({ htmlExtensions: [gfmHtml()] })(events))
  const elements = childNodes.filter((node) => 'tagName' in node)
  if (!elements.length || elements.some((node) => node.tagName !== 'p')) return moment
  const paragraphs = events.flatMap(([edge, token]) =>
    edge === 'exit' && token.type === 'paragraph' ? [token] : [],
  )
  if (paragraphs.length !== elements.length) return moment

  // Keep the source gaps between paragraphs when rendering them as inline HTML.
  let end = 0
  const parts: string[] = []
  for (const [index, element] of elements.entries()) {
    const token = paragraphs[index]!
    const gap = moment.body.slice(end, token.start.offset)
    addLinkSounds(element)
    const markup = serialize(element)
    if (gap.trim() || markup.includes('<img')) return moment
    parts.push(gap, markup)
    end = token.end.offset
  }
  const trailing = moment.body.slice(end)
  if (trailing.trim()) return moment
  return { ...moment, preview: { inlineHtml: parts.join('') + trailing } }
}
