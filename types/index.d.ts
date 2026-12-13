export type SkillRow = { name: string; desc: string; source: string; plugin?: string; isMine?: boolean; isEnabled?: boolean; isManual?: boolean }
export type PluginRow = { name: string; desc: string; isOn: boolean }
/** A one-liner in the person's language and a group id for a skill; `d` is the description it was made from. */
export type SkillInfo = { group: string; line: string; d: string }

declare module 'claude-code' {
  interface PluginState {
    'skill-panel': {
      skills: Shaped<SkillRow[]>
      info: Shaped<Record<string, SkillInfo>>
      note: string
      opened: Shaped<string[]>
      lang: string
      favorites: string[]
      plugins: Shaped<PluginRow[]>
    }
  }
}
