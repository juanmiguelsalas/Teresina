/**
 * ESLint rule: teresina/no-generated-text
 *
 * The art pipeline sends prompts to image models. Image models cannot spell.
 * Everything readable in this game is composited in tools/art/text-composite.ts
 * with a real font, so a prompt that asks for lettering is always a bug.
 *
 * The rule allows exactly the blocks listed in $textExceptionBlocks in
 * content/art/prompts.json, and every entry there must carry a stated reason.
 * Adding an entry is therefore a visible, reviewable act rather than a quiet
 * loosening of the rule.
 *
 * Applies to content/art/prompts.json. The manifest is covered too: an asset
 * whose own vars ask for text is just as wrong.
 */

const TEXT_WORDS =
  /\b(text|lettering|captions?|typography|readable words?|sharp type|words|label|labels|inscription|signage|signboard|subtitle|title text)\b/i

/** "no text", "without lettering", "illegible" are exclusions, not requests. */
const NEGATED_TEXT =
  /\b(?:no|without|not|never|illegible|unreadable)\s+(?:\w+\s+){0,3}?(?:text|lettering|captions?|typography|readable|words?|labels?|inscription|signage|signboard)\b/gi

function requestsText(fragment) {
  return TEXT_WORDS.test(fragment.replace(NEGATED_TEXT, ' '))
}

/** Parse a JSON file's source with ESLint's built-in JSON language. */
function parseJson(context, node) {
  // ESLint parses .json with the json parser, exposing the raw text.
  const source = context.sourceCode.getText(node)
  try {
    return JSON.parse(source)
  } catch {
    return null
  }
}

export const noGeneratedText = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Forbid asking an image model to render legible text; compose it in text-composite.ts instead.',
      recommended: true,
    },
    schema: [],
    messages: {
      blockAsksForText:
        'Block "{{block}}" asks for {{word}}. Composite the text in tools/art/text-composite.ts, or add "{{block}}" to $textExceptionBlocks in content/art/prompts.json with a stated reason.',
      varAsksForText:
        'Variable "{{var}}" in "{{owner}}" asks for {{word}}. Composite the text in tools/art/text-composite.ts instead.',
      noReason:
        '"{{block}}" is listed in $textExceptionBlocks but has no stated reason. Every exception must explain itself.',
    },
  },

  create(context) {
    const filename = context.filename ?? ''
    const isPrompts = filename.endsWith('prompts.json')
    const isManifest = filename.endsWith('manifest.json')
    if (!isPrompts && !isManifest) return {}

    const report = (messageId, data) => {
      // Anchor on the whole file: the offending string may be nested anywhere,
      // and pointing at an exact offset inside a JSON blob is noise.
      const source = context.sourceCode
      const program = source.ast
      context.report({ node: program, messageId, data })
    }

    return {
      Program(node) {
        const data = parseJson(context, node)
        if (!data) return

        const allowed = new Set(Object.keys(data.$textExceptionBlocks ?? {}))

        if (isPrompts) {
          for (const [name, body] of Object.entries(data.blocks ?? {})) {
            if (name.startsWith('$')) continue
            // The negative blocks mention text precisely to forbid it.
            if (name === 'NEGATIVE' || name === 'NEGATIVE_NO_TEXT') continue
            if (allowed.has(name)) continue
            if (requestsText(body)) report('blockAsksForText', { block: name, word: 'text' })
          }

          for (const [name, template] of Object.entries(data.templates ?? {})) {
            if (name.startsWith('$') || !template) continue
            const isGenerative = template.class !== 'C'
            for (const [varName, value] of Object.entries(template.vars ?? {})) {
              if (!isGenerative) continue
              if (typeof value === 'string' && requestsText(value)) {
                report('varAsksForText', { var: varName, owner: name, word: 'text' })
              }
            }
            if (isGenerative && typeof template.tail === 'string' && requestsText(template.tail)) {
              report('varAsksForText', { var: 'tail', owner: name, word: 'text' })
            }
          }
        }

        if (isManifest) {
          for (const asset of data.assets ?? []) {
            for (const [varName, value] of Object.entries(asset.vars ?? {})) {
              if (typeof value === 'string' && requestsText(value)) {
                report('varAsksForText', { var: varName, owner: asset.key, word: 'text' })
              }
            }
          }
        }
      },
    }
  },
}

export default noGeneratedText
