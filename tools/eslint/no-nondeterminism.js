/**
 * ESLint rule: teresina/no-nondeterminism
 *
 * The rules core must be a pure function of (save seed, actions). §13.5 lists
 * this as a hard requirement and §13.1 runs the core in Node for the simulation
 * harness, where millions of steps must be reproducible.
 *
 * Math.random and the clock are not detectable by any test that only checks
 * output equality on one run — they produce plausible numbers. They have to be
 * banned structurally, in the one directory where a regression would silently
 * poison every golden replay and every balance measurement taken from then on.
 *
 * Scoped to src/core deliberately. The UI is allowed to animate, time out and
 * randomise a shimmer; the sim harness and the tools are Node code where a
 * timestamp in a filename is the point.
 */

const FORBIDDEN = [
  {
    // The object being called, and the property.
    object: 'Math',
    property: 'random',
    what: 'Math.random()',
    why: 'not seeded, so the day cannot be replayed',
  },
  {
    object: 'Math',
    property: 'randomUUID',
    what: 'Math.randomUUID()',
    why: 'derived from the platform entropy source',
  },
  {
    object: 'Date',
    property: 'now',
    what: 'Date.now()',
    why: 'the wall clock, which is not an input to the rules',
  },
  {
    object: 'Date',
    property: 'parse',
    what: 'Date.parse()',
    why: 'locale-sensitive; use an explicit date library if a real date is needed',
  },
]

export const noNondeterminism = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Forbid wall-clock and unseeded randomness in the deterministic core (§13.5).',
    },
    schema: [],
    messages: {
      forbidden:
        '{{what}} is not allowed in src/core: {{why}}. Use the seeded generators from core/rng.ts instead.',
    },
  },
  create(context) {
    const filename = context.filename ?? ''
    // The rule is also mounted only on src/core by eslint.config.js; this keeps
    // it honest if someone widens the mount by accident.
    const inCore = filename.includes(`${'src'}/core/`) || filename.includes('src\\core\\')
    if (!inCore) return {}

    return {
      CallExpression(node) {
        const callee = node.callee
        if (callee.type !== 'MemberExpression' || callee.computed) return
        if (callee.object.type !== 'Identifier') return
        if (callee.property.type !== 'Identifier') return

        for (const rule of FORBIDDEN) {
          if (callee.object.name !== rule.object) continue
          if (callee.property.name !== rule.property) continue
          context.report({
            node,
            messageId: 'forbidden',
            data: { what: rule.what, why: rule.why },
          })
          return
        }
      },

      // `new Date()` with no argument reads the clock just as surely as Date.now().
      NewExpression(node) {
        if (node.callee.type !== 'Identifier' || node.callee.name !== 'Date') return
        if (node.arguments.length > 0) return
        context.report({
          node,
          messageId: 'forbidden',
          data: { what: 'new Date()', why: 'with no argument it reads the current time' },
        })
      },
    }
  },
}
