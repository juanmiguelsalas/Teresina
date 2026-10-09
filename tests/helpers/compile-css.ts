/**
 * Compiles src/styles.css through PostCSS + Tailwind, the same pipeline
 * Vite runs. Lets tests assert on the final cascade order and generated
 * rules without a browser.
 */
import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import tailwindcss from 'tailwindcss'

const ROOT = path.resolve(__dirname, '../..')
const STYLES_PATH = path.join(ROOT, 'src/styles.css')
const CONFIG_PATH = path.join(ROOT, 'tailwind.config.js')

let cached: string | null = null

export async function compileCss(): Promise<string> {
  if (cached !== null) {
    return cached
  }

  const source = fs.readFileSync(STYLES_PATH, 'utf-8')
  const result = await postcss([tailwindcss(CONFIG_PATH)]).process(source, {
    from: STYLES_PATH,
  })
  cached = result.css

  return cached
}

/** Offset of the first rule whose selector contains `selector`; -1 if absent. */
export function ruleOffset(css: string, selector: string): number {
  return css.indexOf(selector)
}
