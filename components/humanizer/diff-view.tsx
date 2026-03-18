"use client"

interface DiffViewProps {
  original: string
  humanized: string
}

type DiffOp =
  | { type: "keep"; word: string }
  | { type: "remove"; word: string }
  | { type: "add"; word: string }

function computeLCS(a: string[], b: string[]): number[][] {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
      }
    }
  }

  return dp
}

function buildDiff(original: string[], humanized: string[]): DiffOp[] {
  const dp = computeLCS(original, humanized)
  const ops: DiffOp[] = []

  let i = original.length
  let j = humanized.length

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && original[i - 1] === humanized[j - 1]) {
      ops.push({ type: "keep", word: original[i - 1] })
      i--
      j--
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.push({ type: "add", word: humanized[j - 1] })
      j--
    } else {
      ops.push({ type: "remove", word: original[i - 1] })
      i--
    }
  }

  return ops.reverse()
}

export function DiffView({ original, humanized }: DiffViewProps) {
  const originalWords = original.trim().split(/\s+/).filter(Boolean)
  const humanizedWords = humanized.trim().split(/\s+/).filter(Boolean)
  const ops = buildDiff(originalWords, humanizedWords)

  return (
    <div className="rounded-lg border border-[var(--vv-border)] bg-white p-4 text-sm leading-relaxed text-[var(--vv-text-primary)]">
      <p className="flex flex-wrap gap-x-1 gap-y-0.5">
        {ops.map((op, idx) => {
          if (op.type === "keep") {
            return <span key={idx}>{op.word}</span>
          }
          if (op.type === "remove") {
            return (
              <span key={idx} className="text-red-500 line-through">
                {op.word}
              </span>
            )
          }
          return (
            <span key={idx} className="font-medium text-green-600">
              {op.word}
            </span>
          )
        })}
      </p>
    </div>
  )
}
