/**
 * Which catalog leaves does anybody actually read?
 *
 * `catalog-completeness.test.ts` answers "is every leaf present, non-empty and
 * translated". This answers a different question: is it *used*. A leaf nobody
 * reads is dead copy — it still has to be kept in three languages, it still
 * shows up in every translation pass, and it is where an untranslated line can
 * hide for years, because no screen will ever contradict it.
 *
 * The scan reads the source, so it has to know every way a component can reach
 * the catalog. Three of them are static and are resolved exactly:
 *
 *   - a property chain, `strings.squero.blueprint.pin1Title`;
 *   - a chain through an alias, `const sa = strings.sailEditor` then `sa.title`;
 *   - a string literal that names a leaf, which is how `messageKey` / `placeKey`
 *     data from `src/core` is resolved.
 *
 * The rest are computed at runtime and cannot be resolved, so they cover a whole
 * subtree instead: `strings.weather[id]`, `Object.entries(t.eras)`,
 * `...strings.common.seasons` and a template literal that starts a path
 * (`` `logbook.templates.log.${kind}` ``). Those are reported as `dynamicRoots`
 * so the guard can require each one to be declared and explained.
 *
 * Files under `src/i18n/translations` are the data itself and are skipped: every
 * key is "read" there by definition.
 *
 * The scan lives in `tools/` rather than in `tests/helpers/` because it has two
 * callers that must not disagree about what "read" means: the guard
 * (`tests/unit/catalog-usage.test.ts`) and the coverage report
 * (`tools/i18n/catalog-coverage.ts`, `npm run catalog:coverage`). A second
 * scanner for the report would be a second answer to the same question, which is
 * the drift this file exists to prevent.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { en } from '../../src/i18n/translations/en.js'

export interface CatalogUsage {
  /** Every leaf of the catalog. */
  leaves: string[]
  /** The leaves read by a static chain, an alias or a path literal. */
  read: string[]
  /** The leaves that no source file reads by any of the means above. */
  unread: string[]
  /** Subtrees a computed read covers, with the file that computes it. */
  dynamicRoots: Map<string, string>
}

/** Every leaf of a catalog, as dotted paths. */
function catalogLeaves(node: unknown, prefix = '', out: string[] = []): string[] {
  if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      catalogLeaves(value, prefix ? `${prefix}.${key}` : key, out)
    }
    return out
  }

  out.push(prefix)
  return out
}

/** Every `.ts` / `.tsx` source file that is not catalog data. */
function sourceFiles(dir = 'src', out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)

    if (statSync(full).isDirectory()) {
      if (!full.includes('i18n/translations')) {
        sourceFiles(full, out)
      }
      continue
    }

    if (/\.tsx?$/.test(entry) && !entry.endsWith('.d.ts')) {
      out.push(full)
    }
  }

  return out
}

export function catalogUsage(): CatalogUsage {
  const leaves = catalogLeaves(en)
  const leafSet = new Set(leaves)
  const prefixes = new Set<string>()

  for (const leaf of leaves) {
    const parts = leaf.split('.')
    for (let index = 1; index < parts.length; index += 1) {
      prefixes.add(parts.slice(0, index).join('.'))
    }
  }

  const isPrefix = (path: string): boolean => prefixes.has(path)
  const read = new Set<string>()
  const dynamicRoots = new Map<string, string>()

  for (const file of sourceFiles()) {
    const text = readFileSync(file, 'utf8')
    const source = ts.createSourceFile(
      file,
      text,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    )

    // `strings` is the catalog object itself, wherever it enters the file.
    const aliases = new Map<string, string>([['strings', '']])

    const resolve = (node: ts.Node): string | null => {
      if (ts.isIdentifier(node)) {
        return aliases.has(node.text) ? aliases.get(node.text)! : null
      }

      if (ts.isPropertyAccessExpression(node)) {
        const base = resolve(node.expression)
        if (base === null) return null
        return base === '' ? node.name.text : `${base}.${node.name.text}`
      }

      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        return node.expression.text === 'getCatalog' ? '' : null
      }

      if (
        ts.isParenthesizedExpression(node) ||
        ts.isAsExpression(node) ||
        ts.isNonNullExpression(node)
      ) {
        return resolve(node.expression)
      }

      return null
    }

    const aliasesOf = (node: ts.Node): void => {
      if (ts.isVariableDeclaration(node) && node.initializer !== undefined) {
        const prefix = resolve(node.initializer)

        if (ts.isIdentifier(node.name) && prefix !== null) {
          aliases.set(node.name.text, prefix)
        }

        if (ts.isObjectBindingPattern(node.name) && prefix !== null && prefix !== '') {
          for (const element of node.name.elements) {
            if (ts.isIdentifier(element.name)) {
              aliases.set(element.name.text, `${prefix}.${element.name.text}`)
            }
          }
        }
      }

      ts.forEachChild(node, aliasesOf)
    }
    aliasesOf(source)

    const cover = (prefix: string): void => {
      if (prefix !== '' && isPrefix(prefix)) {
        dynamicRoots.set(prefix, file)
      }
    }

    const visit = (node: ts.Node): void => {
      // A literal that names a leaf, and a literal that opens a subtree for a
      // template path.
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        if (leafSet.has(node.text)) {
          read.add(node.text)
        } else if (node.text.includes('.') && isPrefix(node.text)) {
          cover(node.text)
        }
      }

      if (ts.isTemplateExpression(node)) {
        const head = node.head.text.replace(/\.$/, '')
        if (head.includes('.')) cover(head)
      }

      // `weather[id]`, and `weather['bora_1']`.
      if (ts.isElementAccessExpression(node)) {
        const prefix = resolve(node.expression)

        if (prefix !== null) {
          const argument = node.argumentExpression
          if (ts.isStringLiteral(argument)) {
            read.add(prefix === '' ? argument.text : `${prefix}.${argument.text}`)
          } else {
            cover(prefix)
          }
        }
      }

      // `Object.entries(eras)`, `Object.values(seasons)`: every leaf below.
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.expression.getText() === 'Object' &&
        ['entries', 'values', 'keys'].includes(node.expression.name.text)
      ) {
        const argument = node.arguments[0]
        if (argument !== undefined) {
          const prefix = resolve(argument)
          if (prefix !== null) cover(prefix)
        }
      }

      // `{ ...strings.common.seasons }`: the spread copies the whole subtree.
      if (ts.isSpreadElement(node) || ts.isSpreadAssignment(node)) {
        const prefix = resolve(node.expression)
        if (prefix !== null) cover(prefix)
      }

      // A chain, taken whole: only a leaf counts as a read. A chain that stops
      // at a prefix is read by whoever receives the object.
      if (ts.isPropertyAccessExpression(node)) {
        const path = resolve(node)
        if (path !== null && leafSet.has(path)) {
          read.add(path)
        }
      }

      ts.forEachChild(node, visit)
    }
    visit(source)
  }

  const covered = (path: string): boolean => {
    for (const prefix of dynamicRoots.keys()) {
      if (path === prefix || path.startsWith(`${prefix}.`)) return true
    }
    return false
  }

  return {
    leaves,
    read: [...read].sort(),
    unread: leaves.filter((leaf) => !read.has(leaf) && !covered(leaf)).sort(),
    dynamicRoots,
  }
}
