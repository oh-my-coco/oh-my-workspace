import { ref } from 'vue'
export const notice = ref(null)
let seq = 0
let timer
export function dismiss(key) {
  if (!key || notice.value?.key === key) {
    clearTimeout(timer)
    notice.value = null
  }
}
function push(message, failed = false) {
  const key = ++seq
  notice.value = { key, message: String(message), failed }
  clearTimeout(timer)
  timer = setTimeout(() => dismiss(key), failed ? 5000 : 3000)
}
export const toast = {
  success(message) {
    push(message, false)
  },
  error(message) {
    push(message, true)
  },
  dismiss,
}
