import { toast } from '@omw/ui'
import { zh } from './zh'
import { address } from './draft'
export function notify(message, failed = false) {
  ;(failed ? toast.error : toast.success)(message)
}
export function reportResults(m, reports) {
  if (!reports) return
  const errors = reports.filter((r) => r.error)
  const text = errors.map((r) => `${address(r.route)}：${r.error}`).join('\n')
  if (errors.some((r) => /身份|认证/.test(r.error)) || errors.length > 1)
    m.fault = text
  else if (text) notify(text, true)
  else
    notify(
      zh.passed
        .replace('{ok}', reports.length)
        .replace('{total}', reports.length),
    )
}
