const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const previewWrapper = document.getElementById('preview-wrapper');
const workspace = document.getElementById('workspace');
const wordCountEl = document.getElementById('word-count');
const syncScrollCheckbox = document.getElementById('sync-scroll');
const statusMessage = document.getElementById('status-message');

const STORAGE_KEY = 'markdown_live_preview_content';
const THEME_KEY = 'markdown_live_preview_theme';
const DRAFTS_KEY = 'markdown_live_preview_drafts';
const VIEW_KEY = 'markdown_live_preview_view';
const SPLIT_KEY = 'markdown_live_preview_split';
const DOMPURIFY_CONFIG = {
  USE_PROFILES: { html: true, mathMl: true },
  ADD_ATTR: ['class', 'role', 'aria-hidden']
};
const missingLibraries = ['marked', 'DOMPurify', 'hljs', 'mermaid', 'katex', 'renderMathInElement']
  .filter((name) => typeof window[name] === 'undefined');

if (missingLibraries.length) {
  statusMessage.textContent = `Kutubxonalar yuklanmadi: ${missingLibraries.join(', ')}`;
  throw new Error(`Missing required libraries: ${missingLibraries.join(', ')}`);
}

const TEMPLATES = {
  standard: `# 🚀 Loyiha Nomi

Loyiha haqida qisqacha, aniq va tushunarli tavsif yozing.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Version](https://img.shields.io/badge/version-1.0.0-green.svg)

## ✨ Asosiy imkoniyatlar
- **Tezkor ishlash:** Zamonaviy texnologiyalar asosida qurilgan.
- **Qulay interfeys:** Har qanday qurilmaga moslashuvchan dizayn.

## 🛠️ O'rnatish va ishga tushirish
\`\`\`bash
git clone https://github.com/username/loyiha-nomi.git
cd loyiha-nomi
\`\`\`

## 📊 Texnologiyalar
| Texnologiya | Vazifasi | Holati |
| :--- | :--- | :---: |
| HTML5 / CSS3 | Interfeys | ✅ |
| JavaScript | Asosiy mantiq | ✅ |

## Litsenziya
[MIT](LICENSE)
`,
  bot: `# 🤖 Telegram Bot Nomi

Foydalanuvchilar uchun qulay va tezkor Telegram bot yoki backend API.

![Python](https://img.shields.io/badge/Python-3.11+-blue?logo=python&logoColor=white)

## 📌 Bot buyruqlari
- \`/start\` — Botni ishga tushirish va asosiy menyu
- \`/help\` — Yordam va qo'llanma

## ⚙️ Sozlash (.env)
Loyiha ildizida \`.env\` faylini yarating:
\`\`\`env
BOT_TOKEN=your-telegram-bot-token
ADMIN_ID=your-admin-id
DATABASE_URL=sqlite:///database.db
\`\`\`

## 🚀 O'rnatish va ishga tushirish
\`\`\`bash
pip install -r requirements.txt
python main.py
\`\`\`

API endpointlari va so'rov namunalarini shu yerda yozing.
`,
  profile: `# Salom, men Ismingiz! 👋

💻 Qisqacha bio va qiziqishlaringizni shu yerda yozing.

## 🛠️ Texnologiyalar
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Linux](https://img.shields.io/badge/Linux-FCC624?style=for-the-badge&logo=linux&logoColor=black)

## 📌 Tanlangan loyihalar
- **[Loyiha nomi](https://github.com/username/project)** — qisqacha tavsif.
- **[Yana bir loyiha](https://github.com/username/another-project)** — qisqacha tavsif.

## 📫 Bog'lanish
- [GitHub](https://github.com/username)
- [LinkedIn](https://linkedin.com/in/username)
- [Telegram](https://t.me/username)
`,
  library: `# 📦 package-name

Kutubxonangizni qisqacha tanishtiring va asosiy foydasini yozing.

![npm](https://img.shields.io/badge/npm-v1.2.0-cb3837?logo=npm)

## 📥 O'rnatish
\`\`\`bash
npm install package-name
# yoki
pip install package-name
\`\`\`

## ⚡ Tezkor misol
\`\`\`javascript
import { convertData } from 'package-name';

const result = convertData({ value: 100, currency: 'UZS' });
console.log(result);
\`\`\`

## 📖 API parametrlari
| Parametr | Turi | Standart | Tavsif |
| :--- | :--- | :--- | :--- |
| \`value\` | \`number\` | \`0\` | Asosiy qiymat |
| \`format\` | \`boolean\` | \`true\` | Natijani formatlash |

## Litsenziya
[MIT](LICENSE)
`,
  minimal: `# Loyiha Nomi

Loyihaning asosiy maqsadi haqida qisqacha tavsif.

## Foydalanish
1. Repozitoriyni yuklab oling.
2. \`index.html\` faylini brauzerda oching.

## Litsenziya
[MIT](LICENSE)
`
};

marked.setOptions({ breaks: true, gfm: true });

let renderVersion = 0;
let selectedDraftId = '';
let loadedDraftContent = editor.value;
let statusTimer;

function setStatus(message, duration = 3500) {
  statusMessage.textContent = message;
  window.clearTimeout(statusTimer);
  if (message && duration > 0) {
    statusTimer = window.setTimeout(() => {
      statusMessage.textContent = '';
    }, duration);
  }
}

function updateStats(text) {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  wordCountEl.textContent = `${words} so'z | ${text.length} belgi`;
}

function uniqueSlug(text, counts) {
  const slug = text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/[`*_~]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_ -]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
  const next = counts.get(slug) || 0;
  counts.set(slug, next + 1);
  return next ? `${slug}-${next}` : slug;
}

function plainHeadingText(text) {
  return text
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_~]/g, '');
}

function addHeadingIds() {
  const counts = new Map();
  preview.querySelectorAll('h1, h2, h3').forEach((heading) => {
    heading.id = uniqueSlug(heading.textContent, counts);
  });
}

const alertIcons = {
  NOTE: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM7.25 6.25h1.5v5h-1.5Zm0-2.5h1.5v1.5h-1.5Z',
  TIP: 'M8 1a5 5 0 0 0-3 9c.7.5 1 1.1 1 2h4c0-.9.3-1.5 1-2a5 5 0 0 0-3-9ZM6 13h4v1H6Zm1 2h2v1H7Z',
  IMPORTANT: 'M8 1.1 9.5 5.4l4.4.1-3.5 2.7 1.3 4.3L8 9.9l-3.7 2.6 1.3-4.3-3.5-2.7 4.4-.1L8 1.1Z',
  WARNING: 'M8 1 15 15H1L8 1Zm-.75 5v4h1.5V6Zm0 5.5V13h1.5v-1.5Z',
  CAUTION: 'M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm0 2a5 5 0 1 1 0 10A5 5 0 0 1 8 3Zm-.75 2v4h1.5V5Zm0 5.5V12h1.5v-1.5Z'
};

function makeAlertIcon(type) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  icon.setAttribute('viewBox', '0 0 16 16');
  icon.setAttribute('aria-hidden', 'true');
  icon.classList.add('markdown-alert-icon');
  path.setAttribute('d', alertIcons[type]);
  icon.append(path);
  return icon;
}

function enhanceAlerts() {
  const labels = {
    NOTE: 'Note',
    TIP: 'Tip',
    IMPORTANT: 'Important',
    WARNING: 'Warning',
    CAUTION: 'Caution'
  };

  preview.querySelectorAll('blockquote').forEach((blockquote) => {
    const firstParagraph = blockquote.querySelector(':scope > p');
    const match = firstParagraph?.textContent.match(/^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i);
    if (!match) return;

    const type = match[1].toUpperCase();
    const message = firstParagraph.textContent.replace(match[0], '').trim();
    blockquote.classList.add('markdown-alert', `markdown-alert-${type.toLowerCase()}`);

    const title = document.createElement('p');
    title.className = 'markdown-alert-title';
    title.append(makeAlertIcon(type), document.createTextNode(labels[type]));
    firstParagraph.replaceWith(title);

    if (message) {
      const body = document.createElement('p');
      body.textContent = message;
      title.after(body);
    }
  });
}

function highlightCode() {
  preview.querySelectorAll('pre code').forEach((block) => {
    const languageClass = [...block.classList].find((className) => className.startsWith('language-'));
    const language = languageClass?.slice('language-'.length);
    if (language && hljs.getLanguage(language)) {
      hljs.highlightElement(block);
    } else {
      block.innerHTML = hljs.highlightAuto(block.textContent).value;
      block.classList.add('hljs');
    }
  });
}

async function renderMermaid(version) {
  const blocks = [...preview.querySelectorAll('pre code.language-mermaid')];
  for (const [index, block] of blocks.entries()) {
    const source = block.textContent;
    const container = document.createElement('div');
    container.className = 'mermaid-diagram';
    container.setAttribute('role', 'img');
    container.setAttribute('aria-label', 'Mermaid diagram');
    block.closest('pre').replaceWith(container);

    try {
      const result = await mermaid.render(`readme-diagram-${version}-${index}`, source);
      if (version !== renderVersion) return;
      container.innerHTML = DOMPurify.sanitize(result.svg, {
        USE_PROFILES: { svg: true, svgFilters: true },
        ADD_ATTR: ['class', 'role', 'aria-hidden', 'focusable']
      });
      result.bindFunctions?.(container);
    } catch (error) {
      if (version === renderVersion) {
        container.classList.add('diagram-error');
        container.textContent = `Diagrammani ko'rsatib bo'lmadi: ${error.message}`;
      }
      console.error('Mermaid render failed:', error);
    }
  }
}

function renderMarkdown() {
  const version = ++renderVersion;
  const dirtyHtml = marked.parse(editor.value);
  preview.innerHTML = DOMPurify.sanitize(dirtyHtml, DOMPURIFY_CONFIG);
  enhanceAlerts();
  addHeadingIds();
  highlightCode();
  renderMathInElement(preview, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '\\[', right: '\\]', display: true },
      { left: '\\(', right: '\\)', display: false },
      { left: '$', right: '$', display: false }
    ],
    trust: false,
    throwOnError: false
  });
  void renderMermaid(version);
  updateStats(editor.value);
  localStorage.setItem(STORAGE_KEY, editor.value);
}

function insertAtSelection(text) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  editor.setRangeText(text, start, end, 'end');
  editor.focus();
  renderMarkdown();
}

function insertBlock(text) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const before = editor.value.slice(0, start);
  const after = editor.value.slice(end);
  const prefix = before && !before.endsWith('\n\n') ? '\n\n' : '';
  const suffix = after && !after.startsWith('\n') ? '\n\n' : '\n';
  insertAtSelection(`${prefix}${text}${suffix}`);
}

function insertMarkdown(type) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.slice(start, end);
  let replacement = '';

  switch (type) {
    case 'h1':
    case 'h2':
    case 'h3': {
      const hashes = type === 'h1' ? '#' : type === 'h2' ? '##' : '###';
      const label = type === 'h1' ? 'Sarlavha 1' : type === 'h2' ? 'Sarlavha 2' : 'Sarlavha 3';
      const prefix = start > 0 && editor.value[start - 1] !== '\n' ? '\n' : '';
      const suffix = end < editor.value.length && editor.value[end] !== '\n' ? '\n' : '';
      replacement = `${prefix}${hashes} ${selected || label}${suffix}`;
      break;
    }
    case 'bold': replacement = `**${selected || 'qalin matn'}**`; break;
    case 'italic': replacement = `*${selected || 'kursiv matn'}*`; break;
    case 'strike': replacement = `~~${selected || 'chizilgan matn'}~~`; break;
    case 'link': replacement = `[${selected || 'Havola matni'}](https://github.com)`; break;
    case 'image': replacement = `![Rasm tavsifi](https://example.com/image.png)`; break;
    case 'code': replacement = `\n\`\`\`javascript\n${selected || '// Kodingizni bu yerga yozing'}\n\`\`\`\n`; break;
    case 'quote': replacement = `\n> ${selected || 'Muhim iqtibos matni'}\n`; break;
    case 'list': replacement = `\n- Birinchi band\n- Ikkinchi band\n- Uchinchi band\n`; break;
    default: return;
  }

  insertAtSelection(replacement);
}

document.querySelectorAll('.toolbar [data-action]').forEach((button) => {
  button.addEventListener('click', () => insertMarkdown(button.dataset.action));
});

editor.addEventListener('keydown', (event) => {
  if (event.ctrlKey && event.key.toLowerCase() === 'b') {
    event.preventDefault();
    insertMarkdown('bold');
  } else if (event.ctrlKey && event.key.toLowerCase() === 'i') {
    event.preventDefault();
    insertMarkdown('italic');
  } else if (event.key === 'Tab') {
    event.preventDefault();
    editor.setRangeText('  ', editor.selectionStart, editor.selectionEnd, 'end');
    renderMarkdown();
  }
});

editor.addEventListener('input', () => {
  renderMarkdown();
  updateFindCounter();
});

editor.addEventListener('scroll', () => {
  if (!syncScrollCheckbox.checked) return;
  const editorRange = editor.scrollHeight - editor.clientHeight;
  const previewRange = previewWrapper.scrollHeight - previewWrapper.clientHeight;
  if (editorRange > 0 && previewRange > 0) {
    previewWrapper.scrollTop = (editor.scrollTop / editorRange) * previewRange;
  }
});

document.getElementById('btn-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(editor.value);
    setStatus('Markdown nusxalandi.');
  } catch (error) {
    setStatus(`Nusxalash amalga oshmadi: ${error.message}`);
  }
});

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportHtml() {
  const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  const githubCss = `https://cdn.jsdelivr.net/npm/github-markdown-css@5.8.1/github-markdown-${theme}.min.css`;
  const highlightCss = `https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/github${theme === 'dark' ? '-dark' : ''}.min.css`;
  const html = `<!DOCTYPE html>
<html lang="uz" data-theme="${theme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>README</title>
  <link rel="stylesheet" href="${githubCss}">
  <link rel="stylesheet" href="${highlightCss}">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css">
  <style>
    body{margin:0;padding:32px;background:${theme === 'dark' ? '#0d1117' : '#fff'}}
    .markdown-body{max-width:960px;margin:auto;background:transparent!important}
    .markdown-alert{padding:8px 16px;border-left:4px solid var(--alert-color)}
    .markdown-alert-title{font-weight:600}
    .markdown-alert-note{--alert-color:#0969da}.markdown-alert-tip{--alert-color:#1a7f37}
    .markdown-alert-important{--alert-color:#8250df}.markdown-alert-warning{--alert-color:#9a6700}
    .markdown-alert-caution{--alert-color:#cf222e}
    [data-theme="dark"] .markdown-alert-note{--alert-color:#2f81f7}
    [data-theme="dark"] .markdown-alert-tip{--alert-color:#3fb950}
    [data-theme="dark"] .markdown-alert-important{--alert-color:#a371f7}
    [data-theme="dark"] .markdown-alert-warning{--alert-color:#d29922}
    [data-theme="dark"] .markdown-alert-caution{--alert-color:#f85149}
  </style>
</head>
<body><main class="markdown-body">${preview.innerHTML}</main></body>
</html>`;
  downloadFile('README.html', html, 'text/html;charset=utf-8');
}

document.getElementById('export-menu').addEventListener('click', (event) => {
  const button = event.target.closest('[data-export]');
  if (!button) return;
  if (button.dataset.export === 'md') {
    downloadFile('README.md', editor.value, 'text/markdown;charset=utf-8');
  } else if (button.dataset.export === 'html') {
    exportHtml();
  } else if (button.dataset.export === 'print') {
    window.print();
  }
  closePopover(document.getElementById('btn-export-menu'), document.getElementById('export-menu'));
});

document.getElementById('btn-open').addEventListener('click', () => {
  document.getElementById('file-input').click();
});

async function loadFile(file) {
  if (!/\.(md|markdown|txt)$/i.test(file.name)) {
    setStatus('Faqat .md, .markdown yoki .txt fayllarini ochish mumkin.');
    return;
  }
  try {
    editor.value = await file.text();
    renderMarkdown();
    setStatus(`${file.name} ochildi.`);
  } catch (error) {
    setStatus(`Faylni o'qib bo'lmadi: ${error.message}`);
  }
}

document.getElementById('file-input').addEventListener('change', (event) => {
  const [file] = event.target.files;
  if (file) void loadFile(file);
  event.target.value = '';
});

const editorPane = document.querySelector('.editor-pane');
const dropOverlay = document.getElementById('drop-overlay');
let dragDepth = 0;

editorPane.addEventListener('dragenter', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  event.preventDefault();
  dragDepth += 1;
  dropOverlay.hidden = false;
});

editorPane.addEventListener('dragover', (event) => {
  if (event.dataTransfer?.types.includes('Files')) event.preventDefault();
});

editorPane.addEventListener('dragleave', (event) => {
  if (!event.dataTransfer?.types.includes('Files')) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropOverlay.hidden = true;
});

editorPane.addEventListener('drop', (event) => {
  if (!event.dataTransfer?.files.length) return;
  event.preventDefault();
  dragDepth = 0;
  dropOverlay.hidden = true;
  const [file] = event.dataTransfer.files;
  void loadFile(file);
});

function readDrafts() {
  const saved = localStorage.getItem(DRAFTS_KEY);
  if (!saved) return [];
  try {
    const drafts = JSON.parse(saved);
    return Array.isArray(drafts)
      ? drafts.filter((draft) => draft && typeof draft.id === 'string' && typeof draft.content === 'string')
      : [];
  } catch (error) {
    setStatus(`Saqlangan hujjatlar ro'yxatini o'qib bo'lmadi: ${error.message}`);
    return [];
  }
}

function writeDrafts(drafts) {
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  refreshDraftSelect();
}

function refreshDraftSelect() {
  const select = document.getElementById('draft-select');
  const drafts = readDrafts();
  select.replaceChildren(new Option('Saqlangan hujjatni tanlang', ''));
  drafts.forEach((draft) => select.add(new Option(draft.name, draft.id)));
  select.value = selectedDraftId;
}

document.getElementById('draft-select').addEventListener('change', (event) => {
  const nextId = event.target.value;
  if (!nextId) {
    selectedDraftId = '';
    document.getElementById('draft-name').value = '';
    return;
  }
  if (editor.value !== loadedDraftContent && !confirm("Joriy o'zgarishlar saqlanmagan. Hujjatni almashtirasizmi?")) {
    event.target.value = selectedDraftId;
    return;
  }
  const draft = readDrafts().find((item) => item.id === nextId);
  if (!draft) return;
  selectedDraftId = draft.id;
  loadedDraftContent = draft.content;
  editor.value = draft.content;
  document.getElementById('draft-name').value = draft.name;
  renderMarkdown();
});

document.getElementById('btn-save-draft').addEventListener('click', () => {
  const drafts = readDrafts();
  const nameInput = document.getElementById('draft-name');
  const name = nameInput.value.trim();
  const current = drafts.find((draft) => draft.id === selectedDraftId);
  if (current) {
    current.content = editor.value;
    current.updatedAt = Date.now();
    if (name) current.name = name;
  } else {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
    const draftName = name || `README ${drafts.length + 1}`;
    drafts.push({ id, name: draftName, content: editor.value, updatedAt: Date.now() });
    selectedDraftId = id;
    nameInput.value = draftName;
  }
  loadedDraftContent = editor.value;
  writeDrafts(drafts);
  setStatus('Hujjat saqlandi.');
});

document.getElementById('btn-rename-draft').addEventListener('click', () => {
  const name = document.getElementById('draft-name').value.trim();
  const draft = readDrafts().find((item) => item.id === selectedDraftId);
  if (!draft) {
    setStatus('Avval saqlangan hujjatni tanlang.');
    return;
  }
  if (!name) {
    setStatus('Hujjat nomini kiriting.');
    return;
  }
  const drafts = readDrafts();
  const selected = drafts.find((item) => item.id === selectedDraftId);
  selected.name = name;
  writeDrafts(drafts);
  setStatus('Hujjat nomi yangilandi.');
});

document.getElementById('btn-delete-draft').addEventListener('click', () => {
  if (!selectedDraftId) {
    setStatus('Avval saqlangan hujjatni tanlang.');
    return;
  }
  if (!confirm("Tanlangan saqlangan hujjat o'chirilsinmi?")) return;
  writeDrafts(readDrafts().filter((draft) => draft.id !== selectedDraftId));
  selectedDraftId = '';
  loadedDraftContent = editor.value;
  document.getElementById('draft-select').value = '';
  document.getElementById('draft-name').value = '';
  setStatus("Saqlangan hujjat o'chirildi.");
});

const templateMenuButton = document.getElementById('btn-template-menu');
const templateDropdown = document.getElementById('template-dropdown');

function closeTemplateDropdown() {
  templateDropdown.hidden = true;
  templateDropdown.classList.remove('show');
  templateMenuButton.setAttribute('aria-expanded', 'false');
}

templateMenuButton.addEventListener('click', () => {
  const isOpen = templateDropdown.hidden;
  templateDropdown.hidden = !isOpen;
  templateDropdown.classList.toggle('show', isOpen);
  templateMenuButton.setAttribute('aria-expanded', String(isOpen));
});

templateDropdown.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-template]');
  if (!button) return;
  const template = TEMPLATES[button.dataset.template];
  if (!template) return;
  if (editor.value.trim() && !confirm("Joriy matn o'rniga tanlangan shablon yuklansinmi?")) {
    closeTemplateDropdown();
    return;
  }
  editor.value = template;
  renderMarkdown();
  closeTemplateDropdown();
  editor.focus();
});

function closePopover(button, popover) {
  popover.hidden = true;
  button.setAttribute('aria-expanded', 'false');
}

function togglePopover(button, popover) {
  const shouldOpen = popover.hidden;
  closeAllPopovers();
  if (shouldOpen) {
    popover.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  }
}

function closeAllPopovers() {
  [
    ['btn-table', 'table-picker'],
    ['btn-alert', 'alert-menu'],
    ['btn-emoji', 'emoji-picker'],
    ['btn-export-menu', 'export-menu']
  ].forEach(([buttonId, popoverId]) => {
    const button = document.getElementById(buttonId);
    const popover = document.getElementById(popoverId);
    if (button && popover) closePopover(button, popover);
  });
}

document.getElementById('btn-export-menu').addEventListener('click', (event) => {
  event.stopPropagation();
  togglePopover(event.currentTarget, document.getElementById('export-menu'));
});

const tableButton = document.getElementById('btn-table');
const tablePicker = document.getElementById('table-picker');
const tableGrid = document.getElementById('table-grid');
const tableSize = document.getElementById('table-size');

for (let row = 1; row <= 6; row += 1) {
  for (let column = 1; column <= 6; column += 1) {
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.dataset.rows = String(row);
    cell.dataset.columns = String(column);
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', `${row} qator, ${column} ustun`);
    tableGrid.append(cell);
  }
}

tableButton.addEventListener('click', (event) => {
  event.stopPropagation();
  togglePopover(tableButton, tablePicker);
});

tableGrid.addEventListener('pointerover', (event) => {
  const cell = event.target.closest('[data-rows]');
  if (!cell) return;
  const rows = Number(cell.dataset.rows);
  const columns = Number(cell.dataset.columns);
  tableSize.textContent = `Jadval o'lchami: ${rows} × ${columns}`;
  tableGrid.querySelectorAll('button').forEach((item) => {
    item.classList.toggle('active', Number(item.dataset.rows) <= rows && Number(item.dataset.columns) <= columns);
  });
});

tableGrid.addEventListener('click', (event) => {
  const cell = event.target.closest('[data-rows]');
  if (!cell) return;
  const rows = Number(cell.dataset.rows);
  const columns = Number(cell.dataset.columns);
  const headers = Array.from({ length: columns }, (_, index) => `Ustun ${index + 1}`);
  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...Array.from({ length: rows - 1 }, (_, row) => `| ${headers.map((_, column) => `Ma'lumot ${row + 1}.${column + 1}`).join(' | ')} |`)
  ];
  insertBlock(lines.join('\n'));
  closePopover(tableButton, tablePicker);
});

document.getElementById('btn-alert').addEventListener('click', (event) => {
  event.stopPropagation();
  togglePopover(event.currentTarget, document.getElementById('alert-menu'));
});

document.getElementById('alert-menu').addEventListener('click', (event) => {
  const button = event.target.closest('[data-alert]');
  if (!button) return;
  const message = editor.value.slice(editor.selectionStart, editor.selectionEnd) || 'Alert matni';
  insertBlock(`> [!${button.dataset.alert}]\n> ${message.replace(/\n/g, '\n> ')}`);
  closeAllPopovers();
});

document.getElementById('btn-toc').addEventListener('click', () => {
  const counts = new Map();
  const headings = marked.lexer(editor.value)
    .filter((token) => token.type === 'heading' && token.depth <= 3)
    .map((token) => ({
      depth: token.depth,
      text: plainHeadingText(token.text),
      slug: uniqueSlug(token.text, counts)
    }));
  if (!headings.length) {
    setStatus('TOC yaratish uchun H1–H3 sarlavhalar kerak.');
    return;
  }
  const toc = ['## Mundarija', '', ...headings.map(({ depth, text, slug }) => `${'  '.repeat(depth - 1)}- [${text}](#${slug})`)].join('\n');
  insertBlock(toc);
});

const emojiItems = [
  ['🚀', 'launch rocket start'], ['✨', 'sparkles feature'], ['🛠️', 'tools setup'], ['📌', 'pin note'],
  ['🐛', 'bug issue'], ['📦', 'package release'], ['⚡', 'lightning fast'], ['📄', 'document file'],
  ['🔒', 'lock security'], ['💡', 'idea tip'], ['✅', 'check success'], ['❌', 'cross error'],
  ['🎉', 'party celebration'], ['🔥', 'fire hot'], ['🌟', 'star favorite'], ['📚', 'books docs'],
  ['🔧', 'wrench configure'], ['💻', 'computer code'], ['🤖', 'robot bot'], ['🌐', 'globe web'],
  ['❤️', 'heart love'], ['⚠️', 'warning caution'], ['🧪', 'test'], ['📈', 'chart stats'],
  ['🎨', 'art design'], ['🚧', 'construction work'], ['🔗', 'link'], ['📝', 'memo writing'],
  ['🎯', 'target goal'], ['☁️', 'cloud']
];

const emojiList = document.getElementById('emoji-list');
const emojiSearch = document.getElementById('emoji-search');
emojiItems.forEach(([emoji, keywords]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = emoji;
  button.title = keywords;
  button.dataset.keywords = keywords;
  button.addEventListener('click', () => {
    insertAtSelection(emoji);
    closeAllPopovers();
    editor.focus();
  });
  emojiList.append(button);
});

document.getElementById('btn-emoji').addEventListener('click', (event) => {
  event.stopPropagation();
  togglePopover(event.currentTarget, document.getElementById('emoji-picker'));
  if (!document.getElementById('emoji-picker').hidden) emojiSearch.focus();
});

emojiSearch.addEventListener('input', () => {
  const query = emojiSearch.value.trim().toLowerCase();
  emojiList.querySelectorAll('button').forEach((button) => {
    button.hidden = !button.dataset.keywords.includes(query);
  });
});

const badgeModal = document.getElementById('badge-modal');
const badgeLabel = document.getElementById('badge-label');
const badgeMessage = document.getElementById('badge-message');
const badgeColor = document.getElementById('badge-color');
const badgeStyle = document.getElementById('badge-style');
const badgePreview = document.getElementById('badge-preview-image');

function badgeColorValue() {
  const value = badgeColor.value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value)) return value;
  const presets = ['brightgreen', 'green', 'yellow', 'orange', 'red', 'blue', 'lightgrey', 'success', 'critical'];
  return presets.includes(value.toLowerCase()) ? value : '';
}

function badgeSegment(value) {
  return encodeURIComponent(value.trim()).replace(/-/g, '%2D') || 'badge';
}

function getBadgeUrl() {
  const color = badgeColorValue();
  if (!color) return '';
  const parts = [badgeLabel.value, badgeMessage.value, color].map(badgeSegment);
  const url = new URL(`https://img.shields.io/badge/${parts.join('-')}`);
  url.searchParams.set('style', badgeStyle.value);
  return url.href;
}

function updateBadgePreview() {
  const url = getBadgeUrl();
  if (!url) {
    badgePreview.removeAttribute('src');
    badgePreview.alt = 'Rang nomuvofiq; rang nomi yoki 3/6 xonali hex kiriting.';
    return;
  }
  badgePreview.src = url;
  badgePreview.alt = `${badgeLabel.value || 'Badge'}: ${badgeMessage.value || ''}`;
}

['input', 'change'].forEach((eventName) => {
  [badgeLabel, badgeMessage, badgeColor, badgeStyle].forEach((element) => {
    element.addEventListener(eventName, updateBadgePreview);
  });
});

document.getElementById('btn-badge').addEventListener('click', () => {
  updateBadgePreview();
  badgeModal.showModal();
  badgeLabel.focus();
});

document.getElementById('btn-badge-close').addEventListener('click', () => badgeModal.close());
document.getElementById('btn-badge-cancel').addEventListener('click', () => badgeModal.close());
badgeModal.addEventListener('click', (event) => {
  if (event.target === badgeModal) badgeModal.close();
});

document.getElementById('badge-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!badgeLabel.value.trim() || !badgeMessage.value.trim()) return;
  const url = getBadgeUrl();
  if (!url) {
    setStatus('Rang nomi yoki 3/6 xonali hex rang kiriting.');
    badgeColor.focus();
    return;
  }
  const markdown = `![${badgeLabel.value.trim().replace(/[\[\]]/g, '')}](${url})`;
  badgeModal.close();
  insertAtSelection(markdown);
});

function setTheme(theme) {
  const selectedTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = selectedTheme;
  localStorage.setItem(THEME_KEY, selectedTheme);
  document.getElementById('btn-theme').textContent = selectedTheme === 'light' ? '🌙' : '☀️';
  document.getElementById('github-theme-css').href =
    `https://cdn.jsdelivr.net/npm/github-markdown-css@5.8.1/github-markdown-${selectedTheme}.min.css`;
  document.getElementById('hljs-theme-css').href =
    `https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/styles/github${selectedTheme === 'dark' ? '-dark' : ''}.min.css`;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: selectedTheme === 'dark' ? 'dark' : 'default'
  });
  if (editor.value) renderMarkdown();
}

document.getElementById('btn-theme').addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

document.querySelectorAll('.view-switcher [data-view]').forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

function setView(view) {
  const nextView = ['split', 'editor', 'preview'].includes(view) ? view : 'split';
  workspace.dataset.view = nextView;
  localStorage.setItem(VIEW_KEY, nextView);
  document.querySelectorAll('.view-switcher [data-view]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.view === nextView));
  });
}

const splitter = document.getElementById('splitter');
let resizing = false;
let pointerId = null;

function setSplitFromPointer(event) {
  const bounds = workspace.getBoundingClientRect();
  const isVertical = window.matchMedia('(max-width: 680px)').matches;
  const ratio = isVertical
    ? ((event.clientY - bounds.top) / bounds.height) * 100
    : ((event.clientX - bounds.left) / bounds.width) * 100;
  const split = Math.max(20, Math.min(80, ratio));
  workspace.style.setProperty(isVertical ? '--editor-height' : '--editor-width', `${split}%`);
  localStorage.setItem(SPLIT_KEY, String(split));
}

splitter.addEventListener('pointerdown', (event) => {
  resizing = true;
  pointerId = event.pointerId;
  splitter.setPointerCapture(pointerId);
});

splitter.addEventListener('pointermove', (event) => {
  if (resizing && event.pointerId === pointerId) setSplitFromPointer(event);
});

splitter.addEventListener('pointerup', (event) => {
  if (event.pointerId === pointerId) resizing = false;
});

splitter.addEventListener('pointercancel', () => {
  resizing = false;
});

splitter.addEventListener('keydown', (event) => {
  const isVertical = window.matchMedia('(max-width: 680px)').matches;
  const decrement = isVertical ? event.key === 'ArrowUp' : event.key === 'ArrowLeft';
  const increment = isVertical ? event.key === 'ArrowDown' : event.key === 'ArrowRight';
  if (!decrement && !increment) return;
  event.preventDefault();
  const current = Number(localStorage.getItem(SPLIT_KEY)) || 50;
  const next = Math.max(20, Math.min(80, current + (increment ? 2 : -2)));
  workspace.style.setProperty(isVertical ? '--editor-height' : '--editor-width', `${next}%`);
  localStorage.setItem(SPLIT_KEY, String(next));
});

const savedSplit = Number(localStorage.getItem(SPLIT_KEY));
if (savedSplit >= 20 && savedSplit <= 80) {
  workspace.style.setProperty('--editor-width', `${savedSplit}%`);
  workspace.style.setProperty('--editor-height', `${savedSplit}%`);
}

function setZenMode(enabled) {
  document.body.classList.toggle('zen-mode', enabled);
  document.getElementById('btn-exit-zen').hidden = !enabled;
}

document.getElementById('btn-zen').addEventListener('click', () => setZenMode(true));
document.getElementById('btn-exit-zen').addEventListener('click', () => setZenMode(false));

const findBar = document.getElementById('find-bar');
const findInput = document.getElementById('find-input');
const replaceInput = document.getElementById('replace-input');
const findCount = document.getElementById('find-count');

function findMatches() {
  const query = findInput.value;
  if (!query) return [];
  const text = editor.value.toLowerCase();
  const needle = query.toLowerCase();
  const matches = [];
  let from = 0;
  while (from <= text.length - needle.length) {
    const index = text.indexOf(needle, from);
    if (index < 0) break;
    matches.push(index);
    from = index + needle.length;
  }
  return matches;
}

function updateFindCounter() {
  const matches = findMatches();
  const activeIndex = matches.findIndex((index) => index === editor.selectionStart);
  findCount.textContent = `${matches.length ? (activeIndex >= 0 ? activeIndex + 1 : 0) : 0}/${matches.length}`;
}

function selectFindMatch(direction) {
  const matches = findMatches();
  if (!matches.length) {
    updateFindCounter();
    return;
  }
  let index = matches.findIndex((position) => position >= editor.selectionStart);
  if (direction < 0) {
    index = matches.findLastIndex((position) => position < editor.selectionStart);
    if (index < 0) index = matches.length - 1;
  } else if (index < 0 || (matches[index] === editor.selectionStart && editor.selectionEnd > editor.selectionStart)) {
    index = (index + 1) % matches.length;
  }
  const start = matches[index];
  editor.focus();
  editor.setSelectionRange(start, start + findInput.value.length);
  updateFindCounter();
}

function openFindBar() {
  findBar.hidden = false;
  findInput.focus();
  findInput.select();
  updateFindCounter();
}

document.getElementById('btn-search-toggle').addEventListener('click', openFindBar);
document.getElementById('btn-search-close').addEventListener('click', () => {
  findBar.hidden = true;
  editor.focus();
});
findInput.addEventListener('input', updateFindCounter);
document.getElementById('btn-find-next').addEventListener('click', () => selectFindMatch(1));
document.getElementById('btn-find-prev').addEventListener('click', () => selectFindMatch(-1));

document.getElementById('btn-replace').addEventListener('click', () => {
  const query = findInput.value;
  if (!query) return;
  const selected = editor.value.slice(editor.selectionStart, editor.selectionEnd);
  if (selected.toLowerCase() === query.toLowerCase()) {
    editor.setRangeText(replaceInput.value, editor.selectionStart, editor.selectionEnd, 'end');
    renderMarkdown();
  }
  selectFindMatch(1);
});

document.getElementById('btn-replace-all').addEventListener('click', () => {
  const query = findInput.value;
  if (!query) return;
  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = findMatches().length;
  editor.value = editor.value.replace(new RegExp(escaped, 'gi'), replaceInput.value);
  renderMarkdown();
  updateFindCounter();
  setStatus(`${matches} ta moslik almashtirildi.`);
});

const repoKitButton = document.getElementById('btn-repo-kit');
const repoKitMenu = document.getElementById('repo-kit-menu');
const mitModal = document.getElementById('mit-modal');
const aboutModal = document.getElementById('about-modal');
const mitYear = document.getElementById('mit-year');
const mitHolder = document.getElementById('mit-holder');
const mitPreview = document.getElementById('mit-preview');
const repoDescription = document.getElementById('repo-description');
const descriptionCount = document.getElementById('description-count');
const topicChips = document.getElementById('topic-chips');
const topicInput = document.getElementById('topic-input');
let repoTopics = ['markdown-editor', 'github-readme', 'live-preview', 'vanilla-javascript', 'pwa'];

function closeRepoKitMenu() {
  repoKitMenu.classList.remove('show');
  repoKitMenu.hidden = true;
  repoKitButton.setAttribute('aria-expanded', 'false');
}

function updateMitPreview() {
  const year = mitYear.value.trim() || '2026';
  const holder = mitHolder.value.trim() || 'Copyright Holder';
  mitPreview.value = `MIT License

Copyright (c) ${year} ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;
}

async function copyGeneratedText(text, successMessage) {
  try {
    await navigator.clipboard.writeText(text);
    setStatus(successMessage);
  } catch (error) {
    setStatus(`Nusxalash amalga oshmadi: ${error.message}`);
  }
}

function normalizeTopic(value) {
  return value.trim().toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function renderTopicChips() {
  topicChips.replaceChildren();
  repoTopics.forEach((topic) => {
    const chip = document.createElement('span');
    chip.className = 'topic-chip';
    const label = document.createElement('span');
    label.textContent = topic;
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.textContent = '×';
    removeButton.title = `Remove ${topic}`;
    removeButton.setAttribute('aria-label', `Remove topic ${topic}`);
    removeButton.addEventListener('click', () => {
      repoTopics = repoTopics.filter((item) => item !== topic);
      renderTopicChips();
    });
    chip.append(label, removeButton);
    topicChips.append(chip);
  });
}

function addTopic(value) {
  const topic = normalizeTopic(value);
  if (!topic) {
    setStatus('Topic uchun harf yoki raqam kiriting.');
    return;
  }
  if (!repoTopics.includes(topic)) repoTopics.push(topic);
  renderTopicChips();
  topicInput.value = '';
}

function markdownInlineText(markdown) {
  const template = document.createElement('template');
  template.innerHTML = DOMPurify.sanitize(marked.parseInline(markdown));
  return (template.content.textContent || '').replace(/\s+/g, ' ').trim();
}

function fillAboutFromMarkdown() {
  const source = editor.value.trim();
  if (!source) {
    setStatus('Avval README matnini kiriting.');
    return;
  }
  const tokens = marked.lexer(source);
  const titleToken = tokens.find((token) => token.type === 'heading' && token.depth === 1);
  const summaryToken = tokens.find((token) => token.type === 'paragraph');
  const title = titleToken ? markdownInlineText(titleToken.text) : '';
  const summary = summaryToken ? markdownInlineText(summaryToken.text) : '';
  repoDescription.value = [title, summary].filter(Boolean).join(' — ').slice(0, 350);
  updateDescriptionCount();

  const detectedTopics = [
    ['javascript', /\bjavascript\b/i, 'vanilla-javascript'],
    ['python', /\bpython\b/i, 'python'],
    ['html', /\bhtml5?\b/i, 'html'],
    ['css', /\bcss3?\b/i, 'css'],
    ['telegram', /\btelegram\b/i, 'telegram-bot'],
    ['markdown', /\bmarkdown\b/i, 'markdown'],
    ['pwa', /\bpwa|progressive web app\b/i, 'pwa'],
    ['mermaid', /\bmermaid\b/i, 'mermaid-diagrams'],
    ['katex', /\bkatex|math\b/i, 'katex']
  ];
  const suggested = detectedTopics
    .filter(([, pattern]) => pattern.test(source))
    .map(([, , topic]) => topic);
  repoTopics = [...new Set([...repoTopics, ...suggested])];
  renderTopicChips();
  setStatus('About tavsifi va topiclar README asosida to‘ldirildi.');
}

function updateDescriptionCount() {
  descriptionCount.textContent = `${repoDescription.value.length} / 350`;
}

repoKitButton.addEventListener('click', (event) => {
  event.stopPropagation();
  const shouldOpen = repoKitMenu.hidden;
  closeTemplateDropdown();
  repoKitMenu.hidden = !shouldOpen;
  repoKitMenu.classList.toggle('show', shouldOpen);
  repoKitButton.setAttribute('aria-expanded', String(shouldOpen));
});

repoKitMenu.addEventListener('click', (event) => {
  const option = event.target.closest('[data-repo-tool]');
  if (!option) return;
  closeRepoKitMenu();
  if (option.dataset.repoTool === 'mit') {
    updateMitPreview();
    mitModal.showModal();
  } else {
    aboutModal.showModal();
  }
});

document.getElementById('btn-mit-close').addEventListener('click', () => mitModal.close());
document.getElementById('btn-about-close').addEventListener('click', () => aboutModal.close());
mitModal.addEventListener('click', (event) => {
  if (event.target === mitModal) mitModal.close();
});
aboutModal.addEventListener('click', (event) => {
  if (event.target === aboutModal) aboutModal.close();
});
mitYear.addEventListener('input', updateMitPreview);
mitHolder.addEventListener('input', updateMitPreview);
document.getElementById('btn-copy-license').addEventListener('click', () => {
  copyGeneratedText(mitPreview.value, 'MIT License nusxalandi.');
});
document.getElementById('btn-download-license').addEventListener('click', () => {
  downloadFile('LICENSE', mitPreview.value, 'text/plain;charset=utf-8');
});
document.getElementById('btn-autofill-about').addEventListener('click', fillAboutFromMarkdown);
repoDescription.addEventListener('input', updateDescriptionCount);
document.getElementById('btn-copy-description').addEventListener('click', () => {
  copyGeneratedText(repoDescription.value, 'Repository tavsifi nusxalandi.');
});
document.getElementById('btn-copy-topics').addEventListener('click', () => {
  copyGeneratedText(repoTopics.join(' '), 'GitHub topiclar nusxalandi.');
});
document.getElementById('btn-add-topic').addEventListener('click', () => addTopic(topicInput.value));
topicInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addTopic(topicInput.value);
  }
});

let deferredInstallPrompt = null;
const installButton = document.getElementById('btn-install');
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const result = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.hidden = true;
  setStatus(result.outcome === 'accepted' ? 'Ilova o‘rnatilmoqda.' : 'Ilovani o‘rnatish bekor qilindi.');
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  installButton.hidden = true;
  setStatus('Ilova muvaffaqiyatli o‘rnatildi.');
});

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || window.location.protocol === 'file:') return;
  try {
    await navigator.serviceWorker.register('./sw.js', { scope: './' });
  } catch (error) {
    setStatus(`Offline rejimni yoqib bo‘lmadi: ${error.message}`);
  }
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (badgeModal.open) badgeModal.close();
    if (mitModal.open) mitModal.close();
    if (aboutModal.open) aboutModal.close();
    if (!templateDropdown.hidden) closeTemplateDropdown();
    closeRepoKitMenu();
    closeAllPopovers();
    if (document.body.classList.contains('zen-mode')) setZenMode(false);
    return;
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
    event.preventDefault();
    openFindBar();
  } else if (event.key === 'F11' || ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'f')) {
    event.preventDefault();
    setZenMode(!document.body.classList.contains('zen-mode'));
  }
});

document.getElementById('btn-clear').addEventListener('click', () => {
  if (!editor.value.trim() || confirm("Barcha matnni o'chirishni xohlaysizmi?")) {
    editor.value = '';
    renderMarkdown();
  }
});

document.addEventListener('click', (event) => {
  if (!templateMenuButton.parentElement.contains(event.target)) closeTemplateDropdown();
  if (!repoKitButton.parentElement.contains(event.target)) closeRepoKitMenu();
  if (!event.target.closest('.toolbar-popover') && !event.target.closest('#btn-export-menu')) closeAllPopovers();
});

window.addEventListener('DOMContentLoaded', () => {
  setTheme(localStorage.getItem(THEME_KEY) || 'dark');
  setView(localStorage.getItem(VIEW_KEY) || 'split');
  const savedContent = localStorage.getItem(STORAGE_KEY);
  editor.value = savedContent !== null ? savedContent : TEMPLATES.standard;
  loadedDraftContent = editor.value;
  document.getElementById('draft-name').value = '';
  refreshDraftSelect();
  renderTopicChips();
  updateDescriptionCount();
  updateMitPreview();
  renderMarkdown();
  registerServiceWorker();
});
