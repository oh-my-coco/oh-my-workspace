const endpoint =
  'https://api.github.com/repos/oh-my-coco/oh-my-workspace/releases/latest'
export const installer = 'Oh-My-Workspace-arm64.dmg'

// Stable tags only. Compare components numerically, not as strings.
export function stable(tag) {
  return (
    typeof tag === 'string' &&
    /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(tag)
  )
}

export function newer(tag, previous) {
  if (!stable(tag) || !stable(previous)) return false
  const a = tag.slice(1).split('.').map(BigInt)
  const b = previous.slice(1).split('.').map(BigInt)
  const i = a.findIndex((n, j) => n !== b[j])
  return i !== -1 && a[i] > b[i]
}

export async function checkUpdate(version, request = fetch) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 6000)
  try {
    const response = await request(endpoint, {
      signal: controller.signal,
      credentials: 'omit',
      redirect: 'error',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) return null
    const release = await response.json()
    if (
      release.draft ||
      release.prerelease ||
      !newer(release.tag_name, `v${version}`)
    )
      return null
    const ready = release.assets.some(
      (a) => a.name === installer && a.state === 'uploaded' && a.size > 0,
    )
    return ready ? release.tag_name : null
  } catch {
    // A failed update check must never interfere with a local connection.
    return null
  } finally {
    clearTimeout(timeout)
  }
}

const resumeKey = 'workspace.update.resume'
export function beforeRestart(storage, version, profile) {
  storage.setItem(
    resumeKey,
    JSON.stringify({ version, id: profile?.id ?? null, at: Date.now() }),
  )
}
export function cancelRestart(storage) {
  storage.removeItem(resumeKey)
}
export function startupTarget(storage, version, profiles) {
  const saved = storage.getItem(resumeKey)
  if (saved) {
    cancelRestart(storage)
    let previous
    try {
      previous = JSON.parse(saved)
    } catch {
      return
    }
    const age = Date.now() - previous?.at
    if (previous?.version === version && age >= 0 && age < 600000) {
      return profiles.find((p) => p.id === previous.id)
    }
  }
  return profiles.find((p) => p.auto && p.remember && p.username)
}

// Native code owns the package. Only the explicit confirmation calls install.
export function updater(invoke, render) {
  let state = 'idle',
    version = null
  function set(next, detail = '') {
    state = next
    render({ state, version, detail })
  }
  return {
    phase: () => state,
    later() {
      if (state === 'ready') set('ready', 'later')
    },
    async check() {
      if (!['idle', 'current', 'error'].includes(state)) return
      set('checking')
      try {
        version = await invoke('prepare_update')
        set(version ? 'ready' : 'current')
      } catch {
        set('error', 'updateError')
      }
    },
    async install() {
      if (state !== 'ready') return
      set('installing')
      try {
        await invoke('install_update', { version })
      } catch {
        set('error', 'installError')
      }
    },
  }
}
