import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { PluginRow, SkillInfo, SkillRow } from '../types'

const PANE = 'skill-panel'
const GROUPS = ['video', 'design', 'marketing', 'writing', 'dev', 'docs', 'automation', 'settings', 'other'] as const
type Lang = 'ko' | 'en' | 'ja' | 'zh'

// Every word the panel shows, by language; a language not here falls back to English.
const WORDS = {
  ko: {
    title: '스킬 목록', fav: '★ 즐겨찾기', mine: '📝 내가 만든 스킬', on: '플러그인(ON)', off: '플러그인(OFF)',
    video: '영상·쇼츠', design: '디자인·UI', marketing: '마케팅', writing: '글쓰기·윤문', dev: '코드 리뷰·개발',
    docs: '문서·파일', automation: '브라우저·자동화', settings: '설정·관리', other: '기타',
    loading: '불러오는 중…', describing: '설명 정리 중…', ready: (n: number) => `${n}개 · 마우스를 올리면 설명, 누르면 입력창에 넣기`,
    failed: '불러오기 실패', refresh: '새로고침', favAdd: '즐겨찾기 추가', favRemove: '즐겨찾기 삭제',
    favEmpty: '스킬에 마우스를 올려 「즐겨찾기 추가」를 누르세요', noDesc: '(설명 없음)',
    command: '오른쪽에 스킬 목록 패널을 엽니다', opened: '스킬 목록 패널을 열었습니다.',
  },
  en: {
    title: 'Skills', fav: '★ Favorites', mine: '📝 My skills', on: 'Plugins (ON)', off: 'Plugins (OFF)',
    video: 'Video & shorts', design: 'Design & UI', marketing: 'Marketing', writing: 'Writing & editing', dev: 'Code review & dev',
    docs: 'Docs & files', automation: 'Browser & automation', settings: 'Settings & admin', other: 'Other',
    loading: 'Loading…', describing: 'Writing descriptions…', ready: (n: number) => `${n} skills · hover for details, click to insert`,
    failed: 'Could not load', refresh: 'Refresh', favAdd: 'Add to favorites', favRemove: 'Remove from favorites',
    favEmpty: 'Hover a skill and press “Add to favorites”', noDesc: '(no description)',
    command: 'Open the skill list panel on the right', opened: 'Opened the skill list panel.',
  },
  ja: {
    title: 'スキル一覧', fav: '★ お気に入り', mine: '📝 自作スキル', on: 'プラグイン(ON)', off: 'プラグイン(OFF)',
    video: '動画・ショート', design: 'デザイン・UI', marketing: 'マーケティング', writing: '文章・校正', dev: 'コードレビュー・開発',
    docs: '文書・ファイル', automation: 'ブラウザ・自動化', settings: '設定・管理', other: 'その他',
    loading: '読み込み中…', describing: '説明を作成中…', ready: (n: number) => `${n}件 · ホバーで説明、クリックで入力欄へ`,
    failed: '読み込み失敗', refresh: '更新', favAdd: 'お気に入りに追加', favRemove: 'お気に入りから削除',
    favEmpty: 'スキルにマウスを乗せて「お気に入りに追加」を押してください', noDesc: '(説明なし)',
    command: '右側にスキル一覧パネルを開きます', opened: 'スキル一覧パネルを開きました。',
  },
  zh: {
    title: '技能列表', fav: '★ 收藏', mine: '📝 我的技能', on: '插件(ON)', off: '插件(OFF)',
    video: '视频·短视频', design: '设计·UI', marketing: '营销', writing: '写作·润色', dev: '代码审查·开发',
    docs: '文档·文件', automation: '浏览器·自动化', settings: '设置·管理', other: '其他',
    loading: '加载中…', describing: '正在生成说明…', ready: (n: number) => `${n} 个 · 悬停查看说明，点击插入输入框`,
    failed: '加载失败', refresh: '刷新', favAdd: '加入收藏', favRemove: '取消收藏',
    favEmpty: '将鼠标移到技能上并点击「加入收藏」', noDesc: '(无说明)',
    command: '在右侧打开技能列表面板', opened: '已打开技能列表面板。',
  },
}
const LANG_NAME: Record<Lang, string> = { ko: 'Korean', en: 'English', ja: 'Japanese', zh: 'Simplified Chinese' }
const words = (l: Lang) => WORDS[l] ?? WORDS.en

const STORE_KEY = (l: Lang) => `info-v2-${l}`
const FAV_KEY = 'favorites-v1'

const skills = atom({ plugin: 'skill-panel', key: 'skills' } as const, [], { shape: 'skills-6' })
const info = atom({ plugin: 'skill-panel', key: 'info' } as const, {}, { shape: 'info-2' })
const note = atom({ plugin: 'skill-panel', key: 'note' } as const, '')
const lang = atom({ plugin: 'skill-panel', key: 'lang' } as const, 'en')
// Sections the person opened this session, by id; favorites and their own skills start open.
const opened = atom({ plugin: 'skill-panel', key: 'opened' } as const, ['fav', 'mine'], { shape: 'opened-2' })
const favorites = atom({ plugin: 'skill-panel', key: 'favorites' } as const, [])
const pluginList = atom({ plugin: 'skill-panel', key: 'plugins' } as const, [], { shape: 'plugins-1' })

// The Claude desktop app's own language (its Language menu), read off the app's
// config file: only its "locale" is taken. Windows keeps it under %APPDATA% or a
// Claude-Data profile folder, macOS under Application Support.
async function appLocale($: EngineInterface) {
  const files: string[] = []
  const roaming = await $.env.get('APPDATA')
  const local = await $.env.get('LOCALAPPDATA')
  const home = await homeDir($)
  if (roaming) files.push(`${roaming}/Claude/config.json`)
  if (local)
    for (const d of await $.fs.list(`${local}/Claude-Data`).catch(() => []))
      if (d.kind === 'dir') files.push(`${local}/Claude-Data/${d.name}/config.json`)
  if (home) files.push(`${home}/Library/Application Support/Claude/config.json`)
  for (const f of files) {
    const text = await $.fs.read(f).catch(() => '')
    const locale = /"locale"\s*:\s*"([^"]+)"/.exec(String(text))?.[1]
    if (locale) return locale
  }
  return ''
}

// The app's language first, then the language Claude was set to answer in, then the computer's.
async function detectLang($: EngineInterface): Promise<Lang> {
  const rows = await $.config.list().catch(() => [])
  const set = String(rows.find(r => r.key === 'language')?.value ?? '')
  let system = ''
  try {
    system = Intl.DateTimeFormat().resolvedOptions().locale
  } catch {}
  for (const v of [await appLocale($), /^default/i.test(set) ? '' : set, system]) {
    const t = v.toLowerCase()
    if (/^ko|korean|한국/.test(t)) return 'ko'
    if (/^ja|japanese|日本/.test(t)) return 'ja'
    if (/^zh|chinese|中文/.test(t)) return 'zh'
    if (/^en|english/.test(t)) return 'en'
  }
  return 'en'
}

// The language a load is under way for, and a count that a newer load moves on:
// a load for the same language is not started twice, and one for a language the
// person has since left stops at its next step instead of finishing.
let loadingLang: Lang | undefined
let run = 0

// Reads the session's skills, then asks haiku for a line in the person's language and a group
// for any skill not yet described (cached across sessions in $.store).
async function load($: EngineInterface) {
  const l = await detectLang($)
  if (loadingLang === l) return
  loadingLang = l
  const id = ++run
  const isLive = () => id === run
  await update($, lang, () => l)
  const w = words(l)
  try {
    await update($, note, () => w.loading)
    const commands = await $.command.list()
    const usage = await $.session.usage({ breakdown: 'summary' })
    const listed = usage.context?.breakdown?.skills?.skillFrontmatter ?? []
    const skillNames = new Set<string>(listed.map((s: any) => s.name))
    const rows: SkillRow[] = []
    const seen = new Set<string>()
    for (const c of commands) {
      // A skill: one the context lists as a skill, or any user/plugin command.
      if (!skillNames.has(c.name) && c.source !== 'user' && c.source !== 'plugin') continue
      if (seen.has(c.name)) continue
      seen.add(c.name)
      rows.push({ name: c.name, desc: c.description ?? '', source: c.source, plugin: c.plugin ?? pluginOf(c.name) })
    }
    for (const s of listed) {
      if (seen.has(s.name)) continue
      seen.add(s.name)
      rows.push({ name: s.name, desc: '', source: String(s.source), plugin: s.pluginName ?? pluginOf(s.name) })
    }
    const own = await madeByMe($)
    // Every skill the session loaded is on; skills of a plugin turned off are added as off.
    for (const r of rows) r.isEnabled = true
    // manual: left out of the skill listing the model reads, so it runs only when typed as /name.
    for (const r of rows) r.isManual = !skillNames.has(r.name)
    const found = await installedPlugins($)
    for (const d of found.skills) if (!seen.has(d.name)) rows.push(d)
    await update($, pluginList, () => found.plugins)
    for (const r of rows) r.isMine = (r.source === 'user' || r.source === 'userSettings') && own.has(r.name)
    rows.sort((a, b) => a.name.localeCompare(b.name))
    await update($, skills, () => rows)
    const favs = (await $.store.get(FAV_KEY)) as string[] | undefined
    if (favs) await update($, favorites, () => favs)

    const stored = ((await $.store.get(STORE_KEY(l))) ?? (l === 'ko' ? fromKoreanV1(await $.store.get('info-v1')) : {})) as Record<string, SkillInfo>
    if (!isLive()) return
    await update($, info, () => stored)
    const todo = rows.filter(r => stored[r.name]?.d !== r.desc)
    for (let i = 0; i < todo.length && isLive(); i += 40) {
      const batch = todo.slice(i, i + 40)
      await update($, note, () => `${w.describing} (${i}/${todo.length})`)
      const made = await describe($, batch, l)
      Object.assign(stored, made)
      // Kept even when the person has moved on: it was paid for.
      await $.store.set(STORE_KEY(l), stored)
      if (isLive()) await update($, info, () => ({ ...stored }))
    }
    if (isLive()) await update($, note, () => w.ready(rows.length))
  } catch (err) {
    if (isLive()) await update($, note, () => `${w.failed}: ${String(err).slice(0, 120)}`)
  } finally {
    if (isLive()) loadingLang = undefined
  }
}

// Keeps the Korean lines an earlier version wrote, its group names turned into ids.
function fromKoreanV1(old: unknown): Record<string, SkillInfo> {
  const ids = Object.fromEntries(GROUPS.map(g => [WORDS.ko[g], g]))
  const out: Record<string, SkillInfo> = {}
  for (const [name, v] of Object.entries((old ?? {}) as Record<string, { group?: string; ko?: string; d?: string }>))
    out[name] = { group: ids[v.group ?? ''] ?? 'other', line: String(v.ko ?? ''), d: String(v.d ?? '') }
  return out
}

async function describe($: EngineInterface, batch: SkillRow[], l: Lang) {
  const prompt =
    `Below is a list of Claude Code skills. For each one, write a one- or two-sentence summary (about 80 characters) ` +
    `in plain ${LANG_NAME[l]} that someone who cannot program understands, and pick one group id from: ${GROUPS.join(', ')}.\n` +
    `video = video and shorts; design = design and UI; marketing; writing = writing and editing; dev = code review and development; ` +
    `docs = handling docx/pdf/pptx/xlsx and other files; automation = browser, computer control, scheduled runs; ` +
    `settings = settings, permissions, memory, plugin management; other = anything else.\n` +
    `Answer with a JSON array only, in this form: [{"name":"...","group":"...","line":"..."}]\n\n` +
    batch.map(r => `- ${r.name}: ${r.desc || '(no description)'}`).join('\n')
  const r = await $.model.complete({ model: 'haiku', prompt, maxTokens: 8000 })
  const out: Record<string, SkillInfo> = {}
  if (!r.isAnswered) return out
  const json = r.text.slice(r.text.indexOf('['), r.text.lastIndexOf(']') + 1)
  let parsed: any[] = []
  try {
    parsed = JSON.parse(json)
  } catch {
    return out
  }
  for (const row of batch) {
    const got = parsed.find(p => p?.name === row.name)
    if (!got) continue
    out[row.name] = {
      group: (GROUPS as readonly string[]).includes(got.group) ? got.group : 'other',
      line: String(got.line ?? ''),
      d: row.desc,
    }
  }
  return out
}

// Puts "/name " at the start of the prompt box, keeping what was typed after
// any slash command already there. Never sends.
async function insert($: EngineInterface, name: string) {
  const { text } = await $.prompt.read()
  const rest = String(text ?? '').replace(/^\/\S*\s*/, '')
  await $.prompt.fill({ text: `/${name} ${rest}`, mode: 'replace' })
}

// Stars or unstars a skill; kept across sessions in $.store.
async function toggleFavorite($: EngineInterface, name: string) {
  const list = await update($, favorites, l => (l.includes(name) ? l.filter(x => x !== name) : [...l, name]))
  await $.store.set(FAV_KEY, list)
}

// Personal skills (~/.claude/skills) and the person's own commands.
const isMine = (r: SkillRow) => !!r.isMine

// A rounded outline around a short word, 16 CSS pixels high to sit on a line of body text.
// Every mark is drawn on the same width, outline centred, so marks share a centre and the names after them line up.
const MARK_WIDTH = 50
const pill = (word: string, color: string, width: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${MARK_WIDTH}" height="16" viewBox="0 0 ${MARK_WIDTH} 16">` +
  `<rect x="${(MARK_WIDTH - width) / 2 + 0.5}" y="0.5" width="${width - 1}" height="15" rx="7.5" fill="none" stroke="${color}"/>` +
  `<text x="${MARK_WIDTH / 2}" y="11.5" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="${color}">${word}</text></svg>`
const ENABLE_PILL = pill('enable', '#4caf50', 46)
const DISABLE_PILL = pill('disable', '#e53935', 50)
const AUTO_PILL = pill('auto', '#4caf50', 36)
const MANUAL_PILL = pill('manual', '#e0a040', 48)

async function homeDir($: EngineInterface) {
  return (await $.env.get('USERPROFILE')) ?? (await $.env.get('HOME'))
}

// The installed plugins, on or off, and the skills of those turned off: the
// session never loads those, so they are read off the plugin's folder.
async function installedPlugins($: EngineInterface) {
  const out: SkillRow[] = []
  const plugins: PluginRow[] = []
  const got = await $.state.get({ plugin: 'engine', key: 'plugins' } as const).catch(() => undefined)
  const state = new Map((got?.value ?? []).map(p => [p.name.split('@')[0], p.state] as const))
  const home = await homeDir($)
  if (!home) return { skills: out, plugins }
  const file = await $.fs.read(`${home}/.claude/plugins/installed_plugins.json`).catch(() => '{}')
  const installed = (JSON.parse(String(file)).plugins ?? {}) as Record<string, { installPath?: string }[]>
  for (const [id, copies] of Object.entries(installed)) {
    const plugin = id.split('@')[0]
    const path = copies[0]?.installPath
    if (!path || !state.has(plugin)) continue
    const isOn = state.get(plugin) !== 'disabled'
    const manifest = await $.fs.read(`${path}/.claude-plugin/plugin.json`).catch(() => '{}')
    let about = ''
    try {
      about = String(JSON.parse(String(manifest)).description ?? '')
    } catch {}
    plugins.push({ name: plugin, desc: about, isOn })
    if (isOn) continue
    for (const d of await $.fs.list(`${path}/skills`).catch(() => [])) {
      if (d.kind !== 'dir') continue
      const text = String(await $.fs.read(`${path}/skills/${d.name}/SKILL.md`).catch(() => ''))
      const desc = (/^description:\s*(.*)$/m.exec(text)?.[1] ?? '').replace(/^["']|["']$/g, '')
      out.push({ name: `${plugin}:${d.name}`, desc, source: 'plugin', plugin, isEnabled: false })
    }
  }
  plugins.sort((x, y) => x.name.localeCompare(y.name))
  return { skills: out, plugins }
}

// Folders in ~/.claude/skills the person wrote themselves: ones that came from
// elsewhere carry a licence, a notice or an installer's marker.
async function madeByMe($: EngineInterface) {
  const own = new Set<string>()
  const home = await homeDir($)
  if (!home) return own
  const root = `${home}/.claude/skills`
  const dirs = await $.fs.list(root).catch(() => [])
  for (const d of dirs) {
    if (d.kind !== 'dir' || d.name === 'synced') continue
    const files = await $.fs.list(`${root}/${d.name}`).catch(() => [])
    const names = files.map(f => f.name.toLowerCase())
    if (!names.includes('skill.md')) continue
    if (names.some(n => n.startsWith('license') || n === 'notice' || n === '.pinokio-managed.json')) continue
    own.add(d.name)
  }
  return own
}

function pluginOf(name: string) {
  const i = name.indexOf(':')
  return i > 0 ? name.slice(0, i) : undefined
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const w = words(await detectLang($))
    await $.command.register({ name: 'skill-panel', description: w.command })
    void $.ui.open({ id: PANE, title: w.title })
    void load($)
    // Picks up skills installed or removed mid-session; costs nothing when unchanged.
    $.clock.every(5 * 60 * 1000, () => load($))
    // Follows a change of the app's language within seconds.
    $.clock.every(20 * 1000, async () => {
      const l = await detectLang($)
      if (l !== (await read($, lang))) {
        await $.ui.open({ id: PANE, title: words(l).title })
        await load($)
      }
    })
    return next(e)
  })

  on('command.run', { command: 'skill-panel' }, async $ => {
    const w = words(await detectLang($))
    await $.ui.open({ id: PANE, title: w.title })
    void load($)
    return { text: w.opened }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text, Button } = ui
    // The terminal draws no Svg: there the mark is plain coloured text.
    // A terminal leaves a picture blank, so there the marks are written as text.
    const Svg = 'Svg' in ui && e.surface !== 'terminal' ? ui.Svg : undefined
    const rows = await read($, skills)
    const map = await read($, info)
    const msg = await read($, note)
    const openGroups = await read($, opened)
    const favs = await read($, favorites)
    const allPlugins = await read($, pluginList)
    const w = words((await read($, lang)) as Lang)
    const label = (id: string) => (id.startsWith('g:') ? w[id.slice(2) as (typeof GROUPS)[number]] : w[id as 'fav'])

    // "plugin:skill" runs as "/skill" while no other skill or command has that name;
    // a name two share keeps its prefix, so it stays the one that runs.
    const shortOf = (name: string) => name.slice(name.indexOf(':') + 1)
    const uses = new Map<string, number>()
    for (const r of rows) uses.set(shortOf(r.name), (uses.get(shortOf(r.name)) ?? 0) + 1)
    const typed = (name: string) => (uses.get(shortOf(name)) === 1 ? shortOf(name) : name)

    const sections: [string, SkillRow[]][] = [
      ['fav', favs.map(n => rows.find(r => r.name === n)).filter((r): r is SkillRow => !!r)],
      ['mine', rows.filter(isMine)],
      ...GROUPS.map(g => [`g:${g}`, rows.filter(r => !isMine(r) && (map[r.name]?.group ?? 'other') === g)] as [string, SkillRow[]]),
    ]

    // The hover card floats just under its row and moves nothing, so the rows under the
    // pointer stay put. A Box paints over those drawn before it, so every list below is
    // laid out with column-reverse and its children reversed: what shows lower is drawn
    // first, and a card paints over the rows under it.
    const cardWidth = Math.max(20, (e.props.bodyColumns ?? 40) - 6)
    const card = (...lines: unknown[]) => (
      <Box
        position="absolute"
        top={1.3}
        left={2}
        width={cardWidth}
        display="none"
        hover={{ display: 'flex' }}
        borderStyle="round"
        borderColor="#888888"
        backgroundColor="#2b2b2b"
        flexDirection="column"
        paddingX={1}
      >
        {lines}
      </Box>
    )
    const group = (g: string, count: number, body: unknown[]) => (
      <Box key={`g-${g}`} flexDirection="column-reverse" marginTop={1}>
        {[...body].reverse()}
        <Button key={`toggle-${g}`} plain onPress={() => update($, opened, l => (l.includes(g) ? l.filter(x => x !== g) : [...l, g]))}>
          <Text bold>
            {openGroups.includes(g) ? '▼' : '▶'} {label(g)} ({count})
          </Text>
        </Button>
      </Box>
    )

    const row = (r: SkillRow, g: string) => (
      <Box key={`r-${g}-${r.name}`} flexDirection="column" marginLeft={2}>
        <Box flexDirection="row" alignItems={e.surface === 'terminal' ? 'flex-start' : 'center'}>
          {/* A small rounded outline at the text's own size; no fill, so the chat's background shows. */}
          {/* Skills: off (its plugin is off), manual (typed only) or auto. Plugins use enable/disable. */}
          {(() => {
            const [word, color, svg] = !r.isEnabled
              ? ['disable', '#e53935', DISABLE_PILL]
              : r.isManual
                ? ['manual', '#e0a040', MANUAL_PILL]
                : ['auto', '#4caf50', AUTO_PILL]
            return Svg ? <Svg source={svg} alt={word} width={MARK_WIDTH} height={16} /> : <Box flexShrink={0}><Text color={color}>({word}) </Text></Box>
          })()}
          {/* A fixed two-cell slot, so the name never moves: a starred skill shows its star,
              any other shows an empty one while the pointer is on its row. A terminal may
              have no pointer, so there the empty star is always drawn, reachable by Tab. */}
          {e.surface === 'terminal' ? (
            // Terminals draw the star two cells wide but count it as one, so only its
            // left half took a press; the space inside the button covers the right half.
            <Button
              key={`fav-${g}-${r.name}`}
              plain
              label={favs.includes(r.name) ? w.favRemove : w.favAdd}
              onPress={() => toggleFavorite($, r.name)}
            >
              <Text color="#ffd966">{favs.includes(r.name) ? '★ ' : '☆ '}</Text>
            </Button>
          ) : (
            <Box width={2}>
              <Box {...(favs.includes(r.name) ? {} : { display: 'none' as const, hover: { display: 'flex' as const } })}>
                <Button
                  key={`fav-${g}-${r.name}`}
                  plain
                  label={favs.includes(r.name) ? w.favRemove : w.favAdd}
                  onPress={() => toggleFavorite($, r.name)}
                >
                  <Text color="#ffd966">{favs.includes(r.name) ? '★' : '☆'}</Text>
                </Button>
              </Box>
            </Box>
          )}
          <Button key={`go-${g}-${r.name}`} plain onPress={() => insert($, typed(r.name))}>
            /{typed(r.name)}
          </Button>
        </Box>
        {card(
          <Text color="#e0a040" backgroundColor="#2b2b2b">
            /{r.name}
          </Text>,
          <Text color="#ffffff" backgroundColor="#2b2b2b">
            {map[r.name]?.line || r.desc || w.noDesc}
          </Text>,
        )}
      </Box>
    )

    return (
      <Box flexDirection="column">
        <Box flexDirection="row" justifyContent="space-between">
          <Text dimColor>{msg}</Text>
          <Button key="refresh" onPress={() => load($)}>
            {w.refresh}
          </Button>
        </Box>
        <Box overflowY="scroll" flexDirection="column-reverse">
          {[
            ...sections
              .filter(([g, list]) => g === 'fav' || list.length > 0)
              .map(([g, list]) =>
                group(g, list.length, [
                  ...(openGroups.includes(g) && g === 'fav' && list.length === 0
                    ? [<Text key="fav-empty" dimColor>  {w.favEmpty}</Text>]
                    : []),
                  ...(openGroups.includes(g) ? list.map(r => row(r, g)) : []),
                ]),
              ),
            ...([
              ['on', allPlugins.filter(p => p.isOn)],
              ['off', allPlugins.filter(p => !p.isOn)],
            ] as [string, PluginRow[]][])
              .filter(([, list]) => list.length > 0)
              .map(([g, list]) =>
                group(
                  g,
                  list.length,
                  openGroups.includes(g)
                    ? list.map(p => (
                        <Box key={`pl-${g}-${p.name}`} flexDirection="column" marginLeft={2}>
                          <Box flexDirection="row" alignItems="center">
                            {Svg ? (
                              <Svg source={p.isOn ? ENABLE_PILL : DISABLE_PILL} alt={p.isOn ? 'enable' : 'disable'} width={MARK_WIDTH} height={16} />
                            ) : (
                              <Text color={p.isOn ? '#4caf50' : '#e53935'}>({p.isOn ? 'enable' : 'disable'})</Text>
                            )}
                            <Text> {p.name}</Text>
                          </Box>
                          {card(
                            <Text color="#ffffff" backgroundColor="#2b2b2b">
                              {p.desc || w.noDesc}
                            </Text>,
                          )}
                        </Box>
                      ))
                    : [],
                ),
              ),
          ].reverse()}
        </Box>
      </Box>
    )
  })

}
