# 스킬 목록 패널 (skill-panel)

**Claude 앱 오른쪽에, 내가 가진 스킬을 한눈에 보여 주는 패널입니다.**
스킬 이름을 외울 필요 없이, 찾아서 누르기만 하면 입력창에 `/스킬명` 이 들어갑니다.

[English below](#english)

<img src="images/ko.png" alt="한국어 패널 화면: 묶음별 스킬 목록과 마우스를 올렸을 때 뜨는 설명 상자" width="360">

## 이런 분께 좋아요

- 스킬을 많이 설치했는데 **무엇이 있는지, 이름이 뭐였는지** 기억이 안 나는 분
- 스킬 설명이 영어라 **무슨 일을 하는지 바로 알기 어려운** 분
- 자주 쓰는 스킬을 **눌러서 바로** 쓰고 싶은 분

## 할 수 있는 것

| 기능 | 설명 |
|---|---|
| 📂 **주제별 묶음** | 영상·쇼츠, 디자인·UI, 마케팅, 글쓰기·윤문, 코드 리뷰·개발, 문서·파일, 브라우저·자동화, 설정·관리, 기타로 자동 분류합니다. 처음에는 접혀 있습니다. |
| 💬 **쉬운 설명** | 스킬에 마우스를 올리면 1~2줄 설명이 뜹니다. 내 언어로 쉽게 다시 써 줍니다(Haiku 사용, 한 번 만들면 저장). |
| 👆 **누르면 입력** | 스킬 이름을 누르면 입력창에 `/스킬명` 이 들어갑니다. 보내지는 않으니 뒤에 할 말을 이어 쓰면 됩니다. |
| ★ **즐겨찾기** | 마우스를 올리면 이름 왼쪽에 ☆ 이 나타나고, 누르면 맨 위 「즐겨찾기」에 모입니다. 다른 대화에서도 유지됩니다. |
| 📝 **내가 만든 스킬** | `~/.claude/skills` 에서 직접 만든 스킬만 따로 모읍니다(라이선스 파일이 있는 받아온 스킬은 제외). |
| 🟢 **auto / manual 표시** | **auto** = Claude가 알아서 상황에 맞게 쓰는 스킬, **manual** = `/이름` 으로 직접 불러야만 작동하는 스킬, **enable** = 켜 둔 플러그인, **disable** = 꺼 둔 플러그인과 그 안의 스킬 |
| 🔌 **플러그인 켬/끔 목록** | 설치한 플러그인을 「플러그인(ON)」「플러그인(OFF)」으로 나눠 보여 줍니다. |
| 🌐 **언어 자동 맞춤** | Claude 앱의 Language 설정을 따라 한국어 · English · 日本語 · 中文 으로 바뀝니다(그 밖의 언어는 영어). |
| 🔄 **자동 새로고침** | 5분마다 스킬 목록을 다시 읽습니다. 바로 보고 싶으면 「새로고침」을 누르세요. |

## 설치하기

**터미널에서 Claude Code를 쓰는 경우** — 입력창에 아래 한 줄을 넣고 Enter:

```
/plugin install skill-panel --marketplace cr2atune/skill-panel
```

`Add marketplace?` 가 나오면 `y`, 설치 범위는 그대로 Enter 를 누르면 끝입니다.

**명령창(셸)에서:**

```
claude plugin install skill-panel --marketplace cr2atune/skill-panel
```

**Claude 데스크톱 앱에서** (`/plugin` 이 안 될 때): 입력창 옆 **+** → **Plugins** → **Add marketplace** 에 `cr2atune/skill-panel` 입력 → **Add plugin**.

## 쓰는 법

1. 새 대화를 시작하면 오른쪽에 「스킬 목록」 패널이 열립니다.
2. 닫았다면 입력창에 `/skill-panel` 을 입력하면 다시 열립니다.
3. 묶음 이름(▶)을 눌러 펼치고, 스킬 이름을 누르세요.

### 터미널에서 쓸 때

터미널에서 Claude Code를 실행해도 대화 옆에 패널이 나옵니다. 데스크톱 앱과 다른 점은 이렇습니다.

- auto / manual / enable / disable 표시가 둥근 그림 대신 `(auto)` 처럼 글자로 나옵니다.
- 터미널은 마우스를 올리는 동작이 없어서, 즐겨찾기 별(☆)이 늘 보입니다. 눌러서 추가·삭제합니다.
- 마우스를 올리면 뜨는 설명 상자는 데스크톱 앱에서만 볼 수 있습니다.

## 끄기 · 지우기

- 잠시 끄기: `/plugin` → skill-panel → **Disable**
- 완전히 지우기: `claude plugin uninstall skill-panel`

## 알아 두기

- 스킬 설명을 처음 만들 때 Claude **Haiku** 모델을 조금 사용합니다. 스킬 170개 기준 1~2분 걸리고, 한 번 만든 설명은 저장되어 다시 만들지 않습니다.
- 패널은 내 컴퓨터의 스킬 폴더와 플러그인 목록을 **읽기만** 합니다. 아무 파일도 바꾸거나 밖으로 보내지 않습니다.
- 모바일 앱에서는 일부 표시(둥근 auto/manual 표시)가 글자로 대신 나올 수 있습니다.

---

<a id="english"></a>

# Skill Panel (skill-panel)

**A side panel for Claude that lists every skill you have, at a glance.**
No need to remember skill names: find one, click it, and `/skill-name` is put in the prompt box.

<img src="images/en.png" alt="Panel in English: skills grouped by topic, with the hover card showing a summary" width="360">

## What it does

- **Groups by topic** — video, design & UI, marketing, writing, code review & dev, docs & files, browser & automation, settings, other. Collapsed by default.
- **Plain-language summaries** — hover a skill to see a 1–2 line summary in your language (written once by Haiku, then cached).
- **Click to insert** — puts `/skill-name` in the prompt without sending it.
- **Favorites** — hover a skill, click the ☆ to the left of its name; favorites stay at the top across sessions.
- **My skills** — skills you wrote yourself in `~/.claude/skills` get their own group.
- **auto / manual badges** — *auto*: Claude uses it on its own when it fits; *manual*: runs only when you type `/name`; *enable*: a plugin that is on; *disable*: a plugin you turned off, and its skills.
- **Plugins (ON) / (OFF)** — your installed plugins, split by on and off.
- **Follows your language** — Korean, English, Japanese and Chinese, from the Claude app's Language setting (others fall back to English).

## Install

In a Claude Code terminal session:

```
/plugin install skill-panel --marketplace cr2atune/skill-panel
```

Answer `y` to *Add marketplace?*, then press Enter for the scope.

From a shell:

```
claude plugin install skill-panel --marketplace cr2atune/skill-panel
```

In the Claude desktop app (where `/plugin` does not run): click **+** next to the prompt box → **Plugins** → **Add marketplace** with `cr2atune/skill-panel` → **Add plugin**.

## Use

The panel opens on the right when a session starts. Closed it? Type `/skill-panel`.

### In the terminal

The panel also opens beside the conversation when you run Claude Code in a terminal. The differences from the desktop app:

- The auto / manual / enable / disable tags are drawn as text, like `(auto)`.
- A terminal has no hover, so the favorite star (☆) is always shown. Click it to add or remove a favorite.
- The hover summaries are only available in the desktop app.

## Turn off / remove

`/plugin` → skill-panel → **Disable**, or `claude plugin uninstall skill-panel`.

## Notes

- Summaries use a small amount of Claude Haiku the first time (about 1–2 minutes for ~170 skills), then are cached.
- The panel only reads your skills folder and plugin list; it changes nothing and sends nothing elsewhere.
