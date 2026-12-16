/**
 * Bundle git commit messages (subject + body only) into one markdown file for
 * AI review of change history. Co-authored-by trailers are dropped.
 *
 * Usage: pnpm bundle:commits
 * Output: reports/bundle/commits.md (gitignored via reports/)
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outFile = join(root, 'reports/bundle/commits.md')

const RECORD_SEP = '\x1e'

const CO_AUTHORED_BY_RE = /^co-authored-by:/i

/**
 * @returns {string}
 */
function readGitLog() {
  return execFileSync('git', ['log', `--pretty=format:%B${RECORD_SEP}`], {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
  })
}

/**
 * @typedef {{ subject: string, body: string }} Commit
 */

/**
 * @param {string} raw
 * @returns {Commit[]}
 */
function parseCommits(raw) {
  /** @type {Commit[]} */
  const commits = []
  for (const record of raw.split(RECORD_SEP)) {
    const message = record.trim()
    if (!message) continue
    const [subject = '', ...bodyLines] = message.split('\n')
    const body = bodyLines
      .filter((line) => !CO_AUTHORED_BY_RE.test(line.trim()))
      .join('\n')
      .trim()
    commits.push({ subject: subject.trim(), body })
  }
  return commits
}

/**
 * Chronological index from oldest: feat: init → 001.
 * Git log is newest-first, so reverse the position.
 *
 * @param {number} newestFirstIndex
 * @param {number} total
 * @returns {string}
 */
function formatCommitNo(newestFirstIndex, total) {
  const n = total - newestFirstIndex
  return String(n).padStart(3, '0')
}

/**
 * @param {Commit} commit
 * @param {string} no
 * @returns {string[]}
 */
function renderCommit(commit, no) {
  const lines = [`### ${no} ${commit.subject || '(no subject)'}`, '']
  if (commit.body) {
    lines.push(commit.body, '')
  }
  return lines
}

function main() {
  let commits
  try {
    commits = parseCommits(readGitLog())
  } catch (e) {
    console.error(`[bundle-commits] failed to read git log: ${e.message}`)
    process.exit(1)
  }

  const out = [
    '# Git Commits Bundle',
    '',
    '> 由 `pnpm bundle:commits`（`scripts/bundle-commits.mjs`）生成：仅收录每次提交的 subject 与 body（已去掉 Co-authored-by）。序号从最早提交起计（`feat: init` → `001`）。',
    '',
    `> generatedAt: ${new Date().toISOString()}`,
    '',
    `> commits: ${commits.length}`,
    '',
  ]

  const total = commits.length
  for (let i = 0; i < commits.length; i++) {
    out.push(...renderCommit(commits[i], formatCommitNo(i, total)))
  }

  mkdirSync(dirname(outFile), { recursive: true })
  writeFileSync(outFile, `${out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`, 'utf8')
  console.log(
    `[bundle-commits] wrote ${relative(root, outFile)} (${commits.length} commits)`,
  )
}

main()
