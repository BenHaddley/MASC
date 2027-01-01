import { passed } from '../src/core/segment.ts'

// A metadata record and a successful HTTP request cannot certify playback.
export function approvedAttempt(c, a, origin) {
  if (!a?.ok || a.sampled || a.error || a.id !== c.id || a.video !== c.v || a.start !== c.start || a.end !== c.end)
    return false
  if (!URL.canParse(a.url)) return false
  const url = new URL(a.url)
  if (url.pathname !== '/MASC/' || url.hash !== '#/review/' + c.id || !Number.isFinite(Date.parse(a.date))) return false
  if (
    origin === 'pages'
      ? url.origin !== 'https://benhaddley.github.io'
      : url.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(url.hostname)
  )
    return false
  return (
    passed(c, { ...a, stop: 'end' }) &&
    a.media > 0 &&
    a.advanced - a.first >= 3 &&
    a.rate === 1 &&
    a.requestedRate === 1 &&
    a.paused >= c.start &&
    a.held > 0 &&
    Math.abs(a.paused - a.held) <= 0.26 &&
    Math.abs(a.replay - c.start) <= 2 &&
    a.replayed > a.replay &&
    a.replayRate === 1.5 &&
    Math.abs(a.replaySeek - c.end + 5) < 2 &&
    a.referrer === url.origin + '/'
  )
}
export function reviewedPair(c, source, attempts) {
  if (
    !source ||
    !source.reviewer ||
    !source.first ||
    !source.last ||
    !source.basis ||
    !source.limit ||
    source.video !== c.v ||
    source.start !== c.start ||
    source.end !== c.end ||
    !(source.observedSourceDuration >= c.end)
  )
    return
  const local = attempts.findLast((a) => approvedAttempt(c, a, 'http'))
  const pages = attempts.findLast((a) => approvedAttempt(c, a, 'pages'))
  if (local && pages) return { local, pages }
}
