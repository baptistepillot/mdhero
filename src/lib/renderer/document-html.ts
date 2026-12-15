import type MarkdownIt from "markdown-it";
import { Tokenizer, TokenizerMode, type Token } from "parse5";

const TAGS = new Set([
  "a", "abbr", "address", "b", "bdi", "bdo", "blockquote", "br", "caption",
  "cite", "code", "col", "colgroup", "dd", "del", "details", "dfn", "div",
  "dl", "dt", "em", "figcaption", "figure", "h1", "h2", "h3", "h4", "h5",
  "h6", "hr", "i", "img", "ins", "kbd", "li", "mark", "ol", "p", "pre",
  "q", "rp", "rt", "ruby", "s", "samp", "small", "span", "strong", "sub",
  "summary", "sup", "table", "tbody", "td", "tfoot", "th", "thead", "time",
  "tr", "u", "ul", "var", "wbr",
]);

const GLOBAL_ATTRS = new Set(["dir", "id", "lang", "title"]);
const TAG_ATTRS: Record<string, readonly string[]> = {
  a: ["href"],
  col: ["span"],
  colgroup: ["span"],
  del: ["datetime"],
  details: ["open"],
  img: ["alt", "height", "src", "width"],
  ins: ["datetime"],
  li: ["value"],
  ol: ["reversed", "start", "type"],
  td: ["align", "colspan", "headers", "rowspan"],
  th: ["align", "colspan", "headers", "rowspan", "scope"],
  time: ["datetime"],
  ul: ["type"],
};

const VOID_TAGS = new Set(["br", "col", "hr", "img", "wbr"]);
const HIDDEN_CONTENT_TAGS = new Set(["iframe", "noembed", "noframes", "script", "style", "textarea", "title", "xmp"]);

/** Limit author-supplied HTML before it joins the Markdown renderer's output.
 *  In particular, classes, styles and data attributes remain available to
 *  KaTeX and app features, but documents cannot supply them through raw HTML.
 *  Tokenize without building a tree so separate Markdown tokens can supply
 *  the opening tag, the content, and the closing tag (e.g. `<sub>**x**</sub>`).
 *  The combined document still goes through DOMPurify before display. */
function renderDocumentHtml(source: string, md: MarkdownIt, sourceLine?: number): string {
  const parts: string[] = [];
  const escape = md.utils.escapeHtml;
  let hidden = "";

  function onText({ chars }: Token.CharacterToken) {
    if (!hidden) parts.push(escape(chars));
  }

  const tokenizer = new Tokenizer({}, {
    onStartTag({ tagName, attrs }) {
      if (HIDDEN_CONTENT_TAGS.has(tagName)) {
        hidden = tagName;
        tokenizer.state = TokenizerMode.RAWTEXT;
        return;
      }
      if (!TAGS.has(tagName)) return;

      parts.push(`<${tagName}`);
      for (const { name, value } of attrs) {
        if (!GLOBAL_ATTRS.has(name) && !TAG_ATTRS[tagName]?.includes(name)) continue;
        if ((name === "href" || name === "src") && !md.validateLink(value)) continue;
        if (name === "dir" && !/^(?:auto|ltr|rtl)$/i.test(value)) continue;
        parts.push(` ${name}="${escape(value)}"`);
      }
      if (sourceLine !== undefined) {
        parts.push(` data-source-line="${sourceLine}"`);
        sourceLine = undefined;
      }
      parts.push(">");
    },
    onEndTag({ tagName }) {
      if (tagName === hidden) hidden = "";
      if (TAGS.has(tagName) && !VOID_TAGS.has(tagName)) parts.push(`</${tagName}>`);
    },
    onCharacter: onText,
    onWhitespaceCharacter: onText,
    onNullCharacter: onText,
    onComment() {},
    onDoctype() {},
    onEof() {},
  });
  tokenizer.write(source, true);
  return parts.join("");
}

export function addDocumentHtml(md: MarkdownIt): void {
  md.renderer.rules.html_inline = (tokens, idx) => renderDocumentHtml(tokens[idx].content, md);
  md.renderer.rules.html_block = (tokens, idx) => {
    const token = tokens[idx];
    return renderDocumentHtml(token.content, md, token.level === 0 ? token.map?.[0] : undefined);
  };
}
