import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'skill-panel',
  component: 'Pane',
  requestId: 'skill-panel',
  props: {
    title: '스킬 목록',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

// The engine as the panel meets it; `language` is Claude's language setting, `stored` the cached lines.
function stub(on: any, language: string, stored: Record<string, unknown>, appLocale = '') {
  const seen = { filled: '', saved: undefined as unknown }
  on('config.list', () => ({ value: [{ key: 'language', label: 'Language', kind: 'string', value: language }] }))
  on('command.register', () => ({ value: { command: 'skill-panel' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  // Refusing the first period ends the 5-minute refresh in the test.
  on('clock.every', () => ({ deny: 'test' }))
  on('command.list', () => ({
    value: [
      { name: 'help', description: 'Show help', source: 'builtin' },
      { name: 'docx', description: 'Word files', source: 'builtin' },
      { name: 'my-shorts', description: 'Make shorts', source: 'user' },
      { name: 'archify', description: 'Diagrams', source: 'user' },
      { name: 'mk:ads', description: 'Ads', source: 'plugin', plugin: 'mk' },
    ],
  }))
  on('session.usage', () => ({
    value: { context: { breakdown: { skills: { skillFrontmatter: [{ name: 'docx', source: 'built-in', tokens: 1 }] } } } } as any,
  }))
  on('env.get', () => ({ value: 'C:/home' }))
  on('state.get', (_, e, next) =>
    e.plugin === 'engine' ? { value: { value: [{ name: 'off@market', scope: 'user', state: 'disabled' }, { name: 'mk@market', scope: 'user', state: 'enabled' }], version: 1 } } : next(e),
  )
  on('fs.read', (_, e) => {
    const path = String(e.path).replace(/\\/g, '/')
    if (path.endsWith('plugin.json') && path.includes('/p/off/')) return { value: JSON.stringify({ description: 'Tidy things' }) }
    if (path.endsWith('/Claude/config.json')) return { value: appLocale ? JSON.stringify({ locale: appLocale, other: 'x' }) : '' }
    if (path.endsWith('installed_plugins.json')) return { value: JSON.stringify({ plugins: { 'off@market': [{ installPath: 'C:/p/off' }], 'mk@market': [{ installPath: 'C:/p/mk' }] } }) }
    return { value: '---\nname: tidy\ndescription: Tidies code\n---\n' }
  })
  // my-shorts was written by the person; archify came with a licence.
  on('fs.list', (_, e) => {
    const path = String(e.path).replace(/\\/g, '/')
    if (path.endsWith('/p/off/skills')) return { value: [{ name: 'tidy', kind: 'dir' }] as any }
    if (path.endsWith('/skills')) return { value: [{ name: 'my-shorts', kind: 'dir' }, { name: 'archify', kind: 'dir' }] as any }
    if (path.endsWith('/archify')) return { value: [{ name: 'SKILL.md', kind: 'file' }, { name: 'LICENSE', kind: 'file' }] as any }
    return { value: [{ name: 'SKILL.md', kind: 'file' }] as any }
  })
  on('store.set', (_, e) => {
    if (e.key === 'favorites-v1') seen.saved = e.value
    return { value: { isSet: true, version: 1 } }
  })
  // Cached descriptions, so no model call is needed.
  on('store.get', (_: any, e: any) => ({ value: stored[e.key] }))
  on('prompt.read', () => ({ value: { text: 'hello', cursor: 5 } }))
  on('prompt.fill', (_, e) => {
    seen.filled = e.text
    return { isFilled: true, text: e.text }
  })
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  return seen
}

test('Korean: grouped, a click fills the prompt, the hover card stars', async ($, on) => {
  // An earlier version's Korean lines, kept rather than written again.
  const seen = stub(on, 'korean', {
    'info-v1': {
      docx: { group: '문서·파일', ko: '워드 파일을 만들고 고칩니다', d: 'Word files' },
      'my-shorts': { group: '영상·쇼츠', ko: '쇼츠 영상을 만듭니다', d: 'Make shorts' },
      archify: { group: '디자인·UI', ko: '그림을 그립니다', d: 'Diagrams' },
      'mk:ads': { group: '마케팅', ko: '광고', d: 'Ads' },
      'off:tidy': { group: '기타', ko: '정리', d: 'Tidies code' },
    },
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await new Promise(r => (globalThis as any).setTimeout(r, 50))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // The marks drawn now, by their alt text (find matches no alt).
  const marks = async () => (await ui.findAll({ type: 'Svg' })).map(x => x.props.alt)
  // Only what the person wrote is in their group; the rest sits in its category.
  expect((await ui.find({ type: 'Text', text: /내가 만든/ }))?.text).toBe('▼ 📝 내가 만든 스킬 (1)')
  expect((await ui.find({ type: 'Text', text: /디자인/ }))?.text).toBe('▶ 디자인·UI (1)')
  expect((await ui.find({ type: 'Text', text: /마케팅/ }))?.text).toBe('▶ 마케팅 (1)')
  expect((await ui.find({ type: 'Text', text: /쇼츠 영상/ }))?.text).toBe('쇼츠 영상을 만듭니다')
  expect(await ui.find({ type: 'Text', text: /help/ })).toBe(undefined)
  // Listed for the model: auto; a personal skill left out of the listing: manual.

  await ui.press({ key: 'toggle-g:docs' })
  expect(await marks()).toContain('auto')
  // Skills say auto, not enable: enable is for plugins.
  expect(await marks()).not.toContain('enable')
  // my-shorts is not in the model's listing: manual, and that mark alone (docx and tidy carry the others).
  expect(await marks()).toContain('manual')
  // A skill of a plugin turned off is listed as off.
  await ui.press({ key: 'toggle-g:other' })
  expect(await ui.find({ type: 'Button', key: 'go-g:other-off:tidy' })).not.toBe(undefined)
  expect(await marks()).toContain('disable')
  // The plugin turned off is listed at the bottom, with its own description.
  await ui.press({ key: 'toggle-off' })
  expect((await ui.find({ type: 'Text', text: /^ off$/ }))?.text).toBe(' off')
  // A plugin that is on is listed above it.
  expect((await ui.find({ type: 'Text', text: /플러그인\(ON\)/ }))?.text).toBe('▶ 플러그인(ON) (1)')
  await ui.press({ key: 'toggle-on' })
  expect((await ui.find({ type: 'Text', text: /^ mk$/ }))?.text).toBe(' mk')
  expect(await marks()).toContain('enable')
  expect((await ui.find({ type: 'Text', text: /Tidy things/ }))?.text).toBe('Tidy things')
  await ui.press({ key: 'go-g:docs-docx' })
  expect(seen.filled).toBe('/docx hello')
  // A plugin skill shows and fills its short name.
  await ui.press({ key: 'toggle-g:marketing' })
  expect((await ui.find({ type: 'Button', key: 'go-g:marketing-mk:ads' }))?.text).toBe('/ads')
  // The hover card names it in full.
  expect((await ui.find({ type: 'Text', text: '/mk:ads' }))?.text).toBe('/mk:ads')
  await ui.press({ key: 'go-g:marketing-mk:ads' })
  expect(seen.filled).toBe('/ads hello')

  // The hover card's button stars it, and it shows at the top.
  await ui.press({ key: 'fav-g:docs-docx' })
  expect(seen.saved).toEqual(['docx'])
  expect(await ui.find({ type: 'Button', key: 'go-fav-docx' })).not.toBe(undefined)

  await ui.unmount()
})

test('English: the panel speaks the language Claude is set to', async ($, on) => {
  stub(on, 'English', {
    'info-v2-en': {
      docx: { group: 'docs', line: 'Makes and edits Word files', d: 'Word files' },
      'my-shorts': { group: 'video', line: 'Makes shorts', d: 'Make shorts' },
      archify: { group: 'design', line: 'Draws diagrams', d: 'Diagrams' },
      'mk:ads': { group: 'marketing', line: 'Ads', d: 'Ads' },
      'off:tidy': { group: 'other', line: 'Tidies', d: 'Tidies code' },
    },
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await new Promise(r => (globalThis as any).setTimeout(r, 50))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /My skills/ }))?.text).toBe('▼ 📝 My skills (1)')
  expect((await ui.find({ type: 'Text', text: /Docs/ }))?.text).toBe('▶ Docs & files (1)')
  expect((await ui.find({ type: 'Text', text: /Plugins \(OFF\)/ }))?.text).toBe('▶ Plugins (OFF) (1)')
  expect((await ui.find({ type: 'Text', text: 'Makes shorts' }))?.text).toBe('Makes shorts')
  expect((await ui.find({ type: 'Button', key: 'refresh' }))?.text).toBe('Refresh')
  await ui.unmount()
})

test('the desktop app\'s language wins over the others', async ($, on) => {
  stub(on, 'korean', {}, 'en-US')
  on('model.complete', () => ({ value: { isAnswered: false, reason: 'empty-reply' } }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await new Promise(r => (globalThis as any).setTimeout(r, 50))
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await ui.find({ type: 'Button', key: 'refresh' }))?.text).toBe('Refresh')
  await ui.unmount()
})

test('terminal: the pane draws, with text marks in place of pictures', async ($, on) => {
  stub(on, 'English', {
    'info-v2-en': {
      docx: { group: 'docs', line: 'Makes and edits Word files', d: 'Word files' },
      'my-shorts': { group: 'video', line: 'Makes shorts', d: 'Make shorts' },
    },
  })
  on('model.complete', () => ({ value: { isAnswered: false, reason: 'empty-reply' } }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await new Promise(r => (globalThis as any).setTimeout(r, 50))
  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /My skills/ }))?.text).toBe('▼ 📝 My skills (1)')
  // No pictures here: the mark is the word itself.
  expect(await ui.findAll({ type: 'Svg' })).toEqual([])
  expect((await ui.find({ type: 'Text', text: /^\(manual\)/ }))?.text).toBe('(manual) ')
  // With no pointer to reveal it, the empty star is always there and stars the skill.
  await ui.press({ key: 'fav-mine-my-shorts' })
  expect((await ui.find({ type: 'Button', key: 'go-fav-my-shorts' }))).not.toBe(undefined)
  await ui.unmount()
})
