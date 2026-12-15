// Tiện ích làm sạch HTML Rich Text an toàn (chống XSS) và trích xuất văn bản thuần.

const HTML_ENTITY_MAP: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
}

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'sub',
  'sup',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'span',
  'div',
])

const SAFE_COLOR_REGEX =
  /^(#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|rgba\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*(?:0|1|0?\.\d+)\s*\)|[a-z]{3,20})$/i

const SAFE_ALIGN_REGEX = /^(left|right|center|justify)$/i

const SAFE_CLASS_REGEX = /^ql-(align-(center|right|justify)|indent-[1-8])$/

function sanitizeStyleAttribute(styleValue: string): string {
  const safeDeclarations: string[] = []
  for (const part of styleValue.split(';')) {
    const colonIndex = part.indexOf(':')
    if (colonIndex <= 0) continue
    const prop = part.slice(0, colonIndex).trim().toLowerCase()
    const val = part.slice(colonIndex + 1).trim()
    if (!val || /url\(|expression\(|javascript:/i.test(val)) continue

    if ((prop === 'color' || prop === 'background-color') && SAFE_COLOR_REGEX.test(val)) {
      safeDeclarations.push(`${prop}: ${val}`)
    } else if (prop === 'text-align' && SAFE_ALIGN_REGEX.test(val)) {
      safeDeclarations.push(`text-align: ${val.toLowerCase()}`)
    }
  }
  return safeDeclarations.join('; ')
}

function sanitizeHref(rawHref: string): string | null {
  const trimmed = rawHref.trim()
  if (/^(https?:\/\/|mailto:|\/)/i.test(trimmed)) {
    return trimmed.replace(/"/g, '&quot;')
  }
  return null
}

function sanitizeTagAttributes(tagName: string, rawAttrs: string): string {
  const attrs: string[] = []
  const attrPattern = /([a-zA-Z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g
  let match: RegExpExecArray | null = attrPattern.exec(rawAttrs)

  while (match) {
    const attrName = match[1].toLowerCase()
    const attrVal = match[2] ?? match[3] ?? match[4] ?? ''

    if (attrName === 'style') {
      const safeStyle = sanitizeStyleAttribute(attrVal)
      if (safeStyle) attrs.push(`style="${safeStyle}"`)
    } else if (attrName === 'class') {
      const safeClasses = attrVal
        .split(/\s+/)
        .filter((cls) => SAFE_CLASS_REGEX.test(cls))
      if (safeClasses.length > 0) attrs.push(`class="${safeClasses.join(' ')}"`)
    } else if (tagName === 'li' && attrName === 'data-list') {
      const normalized = attrVal.trim().toLowerCase()
      if (normalized === 'bullet' || normalized === 'ordered') {
        attrs.push(`data-list="${normalized}"`)
      }
    } else if (tagName === 'a' && attrName === 'href') {
      const safeHref = sanitizeHref(attrVal)
      if (safeHref) {
        attrs.push(`href="${safeHref}"`)
        attrs.push('target="_blank"')
        attrs.push('rel="noopener noreferrer"')
      }
    }
    match = attrPattern.exec(rawAttrs)
  }

  return attrs.length > 0 ? ` ${attrs.join(' ')}` : ''
}

export function hasHtmlMarkup(value?: string | null): boolean {
  if (!value) return false
  return /<\/?[a-z][\s\S]*?>/i.test(value)
}

export function stripHtmlTags(html?: string | null): string {
  if (!html) return ''
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li|h[1-6]|blockquote)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(
      /&(?:nbsp|amp|lt|gt|quot|#39|#x27);/gi,
      (entity) => HTML_ENTITY_MAP[entity.toLowerCase()] ?? entity,
    )
    .replace(/\s+/g, ' ')
    .trim()
}

export function normalizeRichTextValue(html?: string | null): string {
  if (!html) return ''
  return stripHtmlTags(html) ? html : ''
}

export function sanitizeRichTextHtml(html?: string | null): string {
  if (!html) return ''

  const withoutDangerousBlocks = html
    .replace(/<(script|style|iframe|object|embed|form|meta|link)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|meta|link)[^>]*\/?>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')

  return withoutDangerousBlocks.replace(
    /<(\/?)([a-zA-Z0-9]+)([^>]*)>/g,
    (_full, slash: string, rawTag: string, rawAttrs: string) => {
      const tag = rawTag.toLowerCase()
      if (!ALLOWED_TAGS.has(tag)) return ''
      if (slash) return tag === 'br' ? '' : `</${tag}>`
      if (tag === 'br') return '<br />'
      const safeAttrs = sanitizeTagAttributes(tag, rawAttrs)
      return `<${tag}${safeAttrs}>`
    },
  )
}
