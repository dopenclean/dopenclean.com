// A button traversal and a native traversal both finish on the existing Helper entry.
export function traverseToHelper() {
  if (!history.state?.fromHelper) return false
  history.back()
  return true
}

export function commitScene(url: string | URL, returning: boolean, replay: boolean, album = false) {
  if (returning) {
    const destination = /\/helper(?:\.html)?\/?$/.test(location.pathname) ? location.href : url
    history.replaceState({...history.state, fromHelper: false, replaySpell: replay, projectReturn: album && replay}, '', destination)
  } else {
    history.pushState({fromHelper: true}, '', url)
  }
}
