import './style.css';
import { NAME, parseState, type State } from './model';
import { createStorage } from './storage';
import { calculate } from './calculator';
import { createTemplate, studioTemplates, type TemplateId } from './studio-templates';
import { mountVisualBuilder } from './visual-builder';
import { attachAppBridge } from './app-bridge';

async function boot() {
type App = 'custom' | 'calculator' | 'notes' | 'tasks' | 'studio' | 'settings' | 'about';
const icons: Record<string, string> = {
  spark: '<path d="M12 2c1.2 5.8 3.2 7.8 9 10-5.8 1.2-7.8 3.2-9 10-1.2-5.8-3.2-7.8-9-10C8.8 9.8 10.8 7.8 12 2Z"/>',
  calculator: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 7h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  notes: '<path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  tasks: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3 3 7-7"/>',
  studio: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19 13.5v-3l-2-.6-.7-1.6 1-1.8-2.1-2.1-1.8 1-1.6-.7L11.5 3h-3l-.6 2-1.6.7-1.8-1-2.1 2.1 1 1.8-.7 1.6-2 .6v3l2 .6.7 1.6-1 1.8 2.1 2.1 1.8-1 1.6.7.6 2h3l.6-2 1.6-.7 1.8 1 2.1-2.1-1-1.8.7-1.6z" transform="translate(2) scale(.85 1)"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  wifi: '<path d="M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0M9 15a4 4 0 0 1 6 0M12 19h.01"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
};
const icon = (name: string, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] ?? icons.spark}</svg>`;
const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing application root');
const storage = await createStorage();
let state: State;
let storageReadFailed = false;
try { state = parseState(await storage.get('state.json')); } catch { state = parseState(null); storageReadFailed = true; }
let saveQueue = Promise.resolve();
function save(): Promise<boolean> {
  if (storageReadFailed) {
    toast(t('Storage could not be read; changes cannot be saved', 'تعذرت قراءة التخزين؛ لا يمكن حفظ التغييرات'));
    return Promise.resolve(false);
  }
  const snapshot = JSON.stringify(state);
  const result = saveQueue.then(() => storage.set('state.json', snapshot));
  saveQueue = result.catch(() => undefined);
  return result.then(() => true, () => {
    toast(t('Could not save changes', 'تعذر حفظ التغييرات'));
    return false;
  });
}
function t(en: string, ar: string) { return state.language === 'ar' ? ar : en; }
function escapeHtml(value: string) { return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;'); }
function appName(app: App) {
  if (app === 'custom') return state.installedApps.find(item => item.id === selectedAppId)?.name ?? t('Your app', 'تطبيقك');
  return ({ custom: t('Your app', 'تطبيقك'), calculator: t('Calculator', 'الآلة الحاسبة'), notes: t('Notes', 'الملاحظات'), tasks: t('Tasks', 'المهام'), studio: 'Nova Studio', settings: t('Settings', 'الإعدادات'), about: t('About', 'حول النظام') })[app];
}
const apps: App[] = ['notes', 'tasks', 'calculator', 'studio', 'settings'];
let current: App | null = null;
let selectedAppId: string | null = null;
let previousFocus: HTMLElement | null = null;
let disposeCurrentApp: (() => void) | null = null;
function appButton(app: App, large = false) {
  return `<button class="app-tile ${large ? 'large' : ''}" data-open="${app}" aria-label="${appName(app)}"><span class="app-icon ${app}">${icon(app, large ? 27 : 23)}</span><span>${appName(app)}</span></button>`;
}
function renderShell() {
  disposeCurrentApp?.(); disposeCurrentApp = null;
  document.documentElement.lang = state.language;
  document.documentElement.dir = state.language === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dataset.theme = state.theme;
  root!.innerHTML = `<div class="workspace">
    <aside class="sidebar"><div class="brand"><span class="brand-mark">${icon('spark', 20)}</span><span>${NAME}<small>YOUR PERSONAL SPACE</small></span></div>
      <div class="side-label">${t('WORKSPACE', 'مساحة العمل')}</div>
      <nav aria-label="${t('Main navigation', 'التنقل الرئيسي')}"><button class="nav-item active" data-home>${icon('grid')}<span>${t('Overview', 'نظرة عامة')}</span></button>${apps.map(app => `<button class="nav-item" data-open="${app}">${icon(app)}<span>${appName(app)}</span></button>`).join('')}</nav>
      <div class="side-bottom"><div class="side-note"><span class="side-note-icon">${icon('spark', 17)}</span><strong>${t('A little space for big ideas.', 'مساحة صغيرة لأفكار كبيرة.')}</strong><p>${t('Made for a more mindful way to work.', 'صُممت لتعمل براحة وتركيز.')}</p></div><button class="profile" data-open="about"><span class="avatar">N</span><span><strong>${t('Your workspace', 'مساحتك الخاصة')}</strong><small>${t('Personal space', 'مساحة شخصية')}</small></span>${icon('arrow', 16)}</button></div>
    </aside>
    <main class="main"><header class="topbar"><div class="breadcrumb">${t('Workspace', 'مساحة العمل')} <span>/</span> <strong>${t('Overview', 'نظرة عامة')}</strong></div><div class="top-actions"><span class="online">${icon('wifi', 16)} <span id="connection"></span></span><button class="icon-button" id="theme-button" aria-label="${t('Toggle theme', 'تغيير المظهر')}">${icon('sun', 19)}</button><span class="top-avatar">N</span></div></header>
      <div class="content"><div class="welcome-row"><div><div class="eyebrow"><span class="eyebrow-dot"></span>${t('YOUR SPACE, YOUR PACE', 'مساحتك، على طريقتك')}</div><h1>${t('Make room for', 'مساحة أوسع')}<br><em>${t('what matters.', 'لما يهمك.')}</em></h1><p class="subtitle">${t('A little more clarity for everything you do.', 'وضوح أكثر لكل ما تفعله.')}</p></div><div class="date-card"><span>${t('TODAY IS', 'اليوم')}</span><strong id="day"></strong><small id="date"></small></div></div>
        <div class="section-heading"><div><span class="section-kicker">01 / ${t('YOUR WORKSPACE', 'مساحة العمل')}</span><h2>${t('Everything in its place.', 'كل شيء في مكانه.')}</h2></div><span class="heading-note">${t('A thoughtful start to your day', 'بداية هادئة ليومك')}</span></div>
        <div class="dashboard"><div class="feature-card"><div class="feature-top"><span class="pill">${icon('spark', 13)} ${t('A FRESH PERSPECTIVE', 'نظرة جديدة')}</span><span class="feature-number">01 — 04</span></div><div class="feature-content"><div><h3>${t('A quieter kind<br>of productivity.', 'إنتاجية<br>بهدوء أكثر.')}</h3><p>${t('Collect your thoughts, make a little progress, and find your flow.', 'اجمع أفكارك، أحرز تقدماً، واعثر على إيقاعك.')}</p><button class="primary-button" data-open="notes">${t('Start with a note', 'ابدأ بملاحظة')} ${icon('arrow', 17)}</button></div><div class="abstract-art" aria-hidden="true"><div class="art-circle"></div><div class="art-arch"></div><div class="art-sun"></div><div class="art-line"></div><span>FORM &amp; FLOW<br>NO. 001</span></div></div><div class="feature-footer"><span>${icon('spark', 15)} ${t('A space to think clearly', 'مساحة للتفكير بوضوح')}</span><span>${t('MADE FOR YOU', 'صُممت لك')}</span></div></div>
          <div class="right-cards"><button class="quick-card" data-open="tasks"><div class="card-icon tasks">${icon('tasks', 21)}</div><span class="card-arrow">${icon('arrow', 19)}</span><h3>${t('A little progress', 'تقدم صغير')}</h3><p>${t('Keep the important things close.', 'احتفظ بما يهمك قريباً.')}</p><span class="card-meta" id="task-summary"></span></button><button class="quick-card studio-card" data-open="studio"><div class="card-icon studio">${icon('studio', 21)}</div><span class="card-arrow">${icon('arrow', 19)}</span><h3>${t('Make something', 'اصنع شيئاً')}</h3><p>${t('A small canvas for your ideas.', 'مساحة صغيرة لأفكارك.')}</p><span class="card-meta">${t('OPEN STUDIO', 'افتح الاستوديو')} ${icon('arrow', 14)}</span></button></div></div>
        <div class="section-heading apps-heading"><div><span class="section-kicker">02 / ${t('THE ESSENTIALS', 'الأساسيات')}</span><h2>${t('Your everyday apps.', 'تطبيقاتك اليومية.')}</h2></div><span class="heading-note">${t('Simple tools, more possibilities', 'أدوات بسيطة، وإمكانيات أكثر')}</span></div><div class="app-grid">${apps.map(app => appButton(app, true)).join('')}</div>${state.installedApps.length ? `<div class="section-heading apps-heading"><div><span class="section-kicker">03 / ${t('MADE BY YOU', 'من صنعك')}</span><h2>${t('Your created apps.', 'تطبيقاتك.')}</h2></div></div><div class="app-grid">${state.installedApps.map(app => `<button class="app-tile large" data-custom="${escapeHtml(app.id)}"><span class="app-icon studio">${icon('studio', 27)}</span><span>${escapeHtml(app.name)}</span></button>`).join('')}</div>` : ''}
        <footer><span>${icon('spark', 14)} ${NAME} <span class="footer-divider">/</span> ${t('A little space of your own.', 'مساحة صغيرة خاصة بك.')}</span><span>${t('DESIGNED FOR THE EVERYDAY', 'مصمم لكل يوم')}</span></footer>
      </div></main><div class="mobile-dock">${apps.filter(app => app !== 'settings').map(app => appButton(app)).join('')}</div><div id="modal-root"></div><div id="toast" role="status" aria-live="polite"></div></div>`;
  root!.querySelectorAll<HTMLElement>('[data-open]').forEach(button => button.addEventListener('click', () => openApp(button.dataset.open as App)));
  root!.querySelectorAll<HTMLButtonElement>('[data-custom]').forEach(button => button.addEventListener('click', () => { selectedAppId = button.dataset.custom ?? null; openApp('custom'); }));
  root!.querySelector('[data-home]')?.addEventListener('click', closeApp);
  root!.querySelector('#theme-button')?.addEventListener('click', () => { state.theme = state.theme === 'light' ? 'dark' : 'light'; save(); renderShell(); });
  updateStatus(); updateTaskSummary();
}
function updateStatus() {
  const online = root!.querySelector('#connection');
  if (online) online.textContent = navigator.onLine ? t('Online', 'متصل') : t('Offline', 'غير متصل');
  const now = new Date();
  const day = root!.querySelector('#day'); const date = root!.querySelector('#date');
  const locale = state.language === 'ar' ? 'ar' : 'en';
  if (day) day.textContent = new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(now);
  if (date) date.textContent = new Intl.DateTimeFormat(locale, { month: 'long', day: 'numeric', year: 'numeric' }).format(now);
}
function updateTaskSummary() {
  const el = root!.querySelector('#task-summary');
  if (el) el.textContent = `${state.tasks.filter(task => !task.done).length} ${t('TO DO', 'مهام متبقية')}`;
}
function toast(message: string) {
  const el = root!.querySelector('#toast'); if (!el) return;
  el.textContent = message; el.classList.add('visible');
  window.setTimeout(() => el.classList.remove('visible'), 3500);
}
function closeApp() { disposeCurrentApp?.(); disposeCurrentApp = null; current = null; const target = root!.querySelector('#modal-root'); if (target) target.innerHTML = ''; updateTaskSummary(); if (previousFocus?.isConnected) previousFocus.focus(); previousFocus = null; }
function openApp(app: App) {
  disposeCurrentApp?.(); disposeCurrentApp = null;
  if (!current && document.activeElement instanceof HTMLElement) previousFocus = document.activeElement;
  current = app;
  const target = root!.querySelector<HTMLDivElement>('#modal-root'); if (!target) return;
  target.innerHTML = `<div class="modal-backdrop"><section class="window" role="dialog" aria-modal="true" aria-label="${escapeHtml(appName(app))}"><header class="window-header"><div class="window-title"><span class="window-icon ${app}">${icon(app === 'about' ? 'info' : app, 17)}</span><strong>${escapeHtml(appName(app))}</strong></div><button class="icon-button close" aria-label="${t('Close', 'إغلاق')}">${icon('close')}</button></header><div class="window-body" id="window-body"></div></section></div>`;
  target.querySelector('.close')?.addEventListener('click', closeApp);
  target.querySelector('.modal-backdrop')?.addEventListener('click', event => { if (event.target === event.currentTarget) closeApp(); });
  renderApp(app);
  target.querySelector<HTMLButtonElement>('.close')?.focus();
}
function renderApp(app: App) {
  const body = root!.querySelector<HTMLDivElement>('#window-body'); if (!body) return;
  if (app === 'custom') {
    const selected = state.installedApps.find(item => item.id === selectedAppId);
    if (!selected) { closeApp(); return; }
    body.innerHTML = `<p class="custom-notice">${t('Runs in an isolated frame. Apps can save data using Nova.storage; other state may reset on close.', 'يعمل داخل إطار معزول. يمكن للتطبيق حفظ البيانات عبر Nova.storage؛ قد تُفقد الحالات الأخرى عند الإغلاق.')}</p><iframe class="custom-frame" title="${escapeHtml(selected.name)}" sandbox="allow-scripts"></iframe><button class="secondary-button uninstall-app">${t('Uninstall', 'إلغاء التثبيت')}</button>`;
    const bridge = attachAppBridge(body.querySelector<HTMLIFrameElement>('iframe')!, selected.html, storage, selected.id);
    disposeCurrentApp = bridge.dispose;
    body.querySelector<HTMLButtonElement>('.uninstall-app')!.addEventListener('click', async event => {
      if (!window.confirm(t('Uninstall this app? Its saved HTML and app data will be removed.', 'إلغاء تثبيت التطبيق؟ سيُحذف ملف HTML وبيانات التطبيق المحفوظة.'))) return;
      const button = event.currentTarget as HTMLButtonElement;
      button.disabled = true;
      const index = state.installedApps.findIndex(item => item.id === selected.id);
      if (index < 0) return;
      state.installedApps.splice(index, 1);
      if (!await save()) {
        state.installedApps.splice(index, 0, selected);
        button.disabled = false; return;
      }
      bridge.dispose();
      let dataDeleted = true;
      try { await bridge.clear(); } catch { dataDeleted = false; }
      if (body.isConnected) { closeApp(); renderShell(); }
      if (!dataDeleted) toast(t('App removed, but its local data could not be deleted', 'حُذف التطبيق لكن تعذر حذف بياناته المحلية'));
    });
  } else if (app === 'notes') {
    body.innerHTML = `<div class="app-intro"><span class="section-kicker">${t('A PLACE TO THINK', 'مساحة للتفكير')}</span><h2>${t('A note to yourself.', 'ملاحظة لنفسك.')}</h2><p>${t('Your thoughts are saved on this device as you write.', 'تُحفظ أفكارك على هذا الجهاز أثناء الكتابة.')}</p></div><textarea class="notes-editor" aria-label="${t('Your notes', 'ملاحظاتك')}" placeholder="${t('Start writing something...', 'ابدأ الكتابة...')}"></textarea><div class="save-caption">${icon('spark', 14)} ${t(storageReadFailed ? 'Storage unavailable; changes cannot be saved' : storage.name === 'Memory' ? 'Temporary: changes are lost when the page closes' : 'Saved locally on this device', storageReadFailed ? 'التخزين غير متاح؛ لا يمكن حفظ التغييرات' : storage.name === 'Memory' ? 'مؤقت: ستفقد التغييرات عند إغلاق الصفحة' : 'محفوظة محلياً على هذا الجهاز')}</div>`;
    const textarea = body.querySelector('textarea')!; textarea.value = state.notes;
    textarea.addEventListener('input', () => { state.notes = textarea.value; save(); });
  } else if (app === 'tasks') {
    body.innerHTML = `<div class="app-intro"><span class="section-kicker">${t('ONE THING AT A TIME', 'شيء واحد في كل مرة')}</span><h2>${t('Make a little progress.', 'أحرز تقدماً صغيراً.')}</h2><p>${t('A simple list for the things on your mind.', 'قائمة بسيطة للأشياء التي تشغل بالك.')}</p></div><form class="task-form"><input maxlength="200" required aria-label="${t('New task', 'مهمة جديدة')}" placeholder="${t('Add something to your list', 'أضف مهمة إلى قائمتك')}"><button class="primary-button" aria-label="${t('Add task', 'إضافة مهمة')}">${icon('plus', 18)}</button></form><div class="task-list"></div>`;
    const list = body.querySelector<HTMLDivElement>('.task-list')!;
    const draw = () => {
      list.innerHTML = state.tasks.length ? state.tasks.map(task => `<div class="task-row"><label><input type="checkbox" data-check="${escapeHtml(task.id)}" ${task.done ? 'checked' : ''}><span class="${task.done ? 'done' : ''}">${escapeHtml(task.text)}</span></label><button class="icon-button" data-delete="${escapeHtml(task.id)}" aria-label="${t('Delete task', 'حذف المهمة')}">${icon('trash', 17)}</button></div>`).join('') : `<div class="empty-state">${t('Your list is clear. Make space for what matters.', 'قائمتك فارغة. خصص وقتاً لما يهمك.')}</div>`;
      list.querySelectorAll<HTMLInputElement>('[data-check]').forEach(input => input.addEventListener('change', () => { const task = state.tasks.find(item => item.id === input.dataset.check); if (task) task.done = input.checked; save(); draw(); }));
      list.querySelectorAll<HTMLButtonElement>('[data-delete]').forEach(button => button.addEventListener('click', () => { state.tasks = state.tasks.filter(item => item.id !== button.dataset.delete); save(); draw(); }));
    };
    body.querySelector('form')!.addEventListener('submit', event => { event.preventDefault(); const input = body.querySelector('input')!; const text = input.value.trim(); if (!text) return; state.tasks.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, text, done: false }); input.value = ''; save(); draw(); }); draw();
  } else if (app === 'calculator') {
    body.innerHTML = `<div class="app-intro"><span class="section-kicker">${t('CALCULATOR', 'الآلة الحاسبة')}</span><h2>${t('A little clarity.', 'حساب بكل بساطة.')}</h2><p>${t('Use parentheses and the four basic operations. Results use JavaScript floating-point arithmetic.', 'استخدم الأقواس والعمليات الأربع. النتائج تعتمد على حساب الفاصلة العائمة في JavaScript.')}</p></div>
      <form class="calculator-form"><label for="expression">${t('Expression', 'التعبير الحسابي')}</label><input id="expression" dir="ltr" autocomplete="off" inputmode="text" maxlength="512" placeholder="(12 + 3) × 2"><div class="calculator-result" aria-live="polite"></div><div class="calculator-keys" dir="ltr">${['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','C','⌫','+','='].map(key => `<button type="${key === '=' ? 'submit' : 'button'}" data-key="${key}">${key}</button>`).join('')}</div></form>`;
    const input = body.querySelector<HTMLInputElement>('#expression')!;
    const result = body.querySelector<HTMLDivElement>('.calculator-result')!;
    body.querySelector('form')!.addEventListener('submit', event => {
      event.preventDefault();
      try { result.textContent = String(calculate(input.value)); result.classList.remove('error'); }
      catch { result.textContent = t('Invalid expression or division by zero', 'تعبير غير صالح أو قسمة على صفر'); result.classList.add('error'); }
    });
    body.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.key!;
      if (key === '=') return;
      if (key === 'C') { input.value = ''; result.textContent = ''; }
      else if (key === '⌫') {
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? start;
        const from = start === end ? Math.max(0, start - 1) : start;
        input.setRangeText('', from, end, 'end');
      } else if (input.value.length < 512) {
        input.setRangeText(key, input.selectionStart ?? input.value.length, input.selectionEnd ?? input.value.length, 'end');
      }
      input.focus();
    }));
  } else if (app === 'studio') {
    body.innerHTML = `<div class="app-intro"><span class="section-kicker">${t('A SMALL CANVAS', 'مساحة للإبداع')}</span><h2>${t('Make something yours.', 'اصنع شيئاً يخصك.')}</h2><p>${t('Build visually or edit HTML, then install your app locally. Apps can save data using Nova.storage. Only run code you trust.', 'صمّم واجهتك أو حرر HTML ثم ثبّت تطبيقك محلياً. يمكن حفظ البيانات عبر Nova.storage. شغّل الكود الموثوق فقط.')}</p></div><div class="studio-layout"><textarea class="code-editor" spellcheck="false" aria-label="HTML">&lt;style&gt;body { font-family: system-ui; padding: 24px; color: #34435a; }&lt;/style&gt;\n&lt;h1&gt;Hello, world.&lt;/h1&gt;\n&lt;p&gt;Make something wonderful.&lt;/p&gt;</textarea><iframe title="${t('Sandboxed app preview', 'معاينة التطبيق المعزولة')}" sandbox="allow-scripts"></iframe></div><button class="primary-button run-button">${t('Run preview', 'تشغيل المعاينة')} ${icon('arrow', 17)}</button>`;
    const editor = body.querySelector('textarea')!; const frame = body.querySelector('iframe')!;
    if (state.studioHtml !== null) editor.value = state.studioHtml;
    let editorRevision = 0;
    editor.addEventListener('input', () => { editorRevision++; state.studioHtml = editor.value; save(); });
    const generator = document.createElement('section');
    generator.className = 'template-panel';
    generator.innerHTML = `<h3>${t('Start from a template', 'ابدأ من قالب')}</h3>
      <p>${t('Creating a template replaces the current document. Preview data is temporary.', 'إنشاء قالب يستبدل المستند الحالي. بيانات المعاينة مؤقتة.')}</p>
      <div class="template-fields"><label>${t('App name', 'اسم التطبيق')}<input maxlength="100" class="template-name" value="${t('My app', 'تطبيقي')}"></label>
      <label>${t('Template', 'القالب')}<select class="template-select">${studioTemplates.map(template => `<option value="${template.id}">${state.language === 'ar' ? template.nameAr : template.name}</option>`).join('')}</select></label>
      <button type="button" class="secondary-button create-template">${t('Create', 'إنشاء')}</button></div><p class="template-description"></p>`;
    body.insertBefore(generator, body.querySelector('.studio-layout'));
    const templateSelect = generator.querySelector<HTMLSelectElement>('.template-select')!;
    const description = generator.querySelector<HTMLParagraphElement>('.template-description')!;
    const describe = () => {
      const template = studioTemplates.find(item => item.id === templateSelect.value);
      description.textContent = template ? (state.language === 'ar' ? template.descriptionAr : template.description) : '';
    };
    templateSelect.addEventListener('change', describe); describe();
    generator.querySelector('.create-template')!.addEventListener('click', () => {
      const template = studioTemplates.find(item => item.id === templateSelect.value);
      if (!template || !window.confirm(t('Replace the current document?', 'هل تريد استبدال المستند الحالي؟'))) return;
      const name = generator.querySelector<HTMLInputElement>('.template-name')!.value;
      editorRevision++;
      editor.value = createTemplate(template.id as TemplateId, name);
      state.studioHtml = editor.value; save(); frame.srcdoc = editor.value;
    });
    const visual = document.createElement('section');
    visual.className = 'template-panel';
    visual.innerHTML = `<h3>${t('Visual builder', 'منشئ الواجهات')}</h3><p>${t('Start a new visual document. Builder changes replace the code editor; manually edited code cannot be imported into the builder. Counters save when installed; preview state is temporary.', 'ابدأ مستنداً مرئياً جديداً. تغييرات المنشئ تستبدل الكود الحالي؛ لا يمكن تحويل الكود المعدل إلى عناصر مرئية. تُحفظ العدادات عند التثبيت؛ بيانات المعاينة مؤقتة.')}</p><button type="button" class="secondary-button start-builder">${t('Start visual builder', 'بدء المنشئ المرئي')}</button><div class="visual-builder"></div>`;
    body.insertBefore(visual, body.querySelector('.studio-layout'));
    visual.querySelector('.start-builder')!.addEventListener('click', event => {
      if (!window.confirm(t('Replace the current document with a new visual design?', 'هل تريد استبدال المستند الحالي بتصميم مرئي جديد؟'))) return;
      (event.currentTarget as HTMLButtonElement).remove();
      mountVisualBuilder(visual.querySelector<HTMLElement>('.visual-builder')!, state.language, html => {
        editorRevision++; editor.value = html; state.studioHtml = html; void save(); frame.srcdoc = html;
      });
    });
    const controls = document.createElement('div');
    controls.className = 'studio-controls';
    controls.innerHTML = `<button class="secondary-button" type="button" data-install>${t('Install app', 'تثبيت التطبيق')}</button><button class="secondary-button" type="button" data-export>${t('Export HTML', 'تصدير HTML')}</button><button class="secondary-button" type="button" data-import>${t('Import HTML', 'استيراد HTML')}</button><input type="file" accept=".html,.htm,text/html" hidden>`;
    body.append(controls);
    controls.querySelector<HTMLButtonElement>('[data-install]')!.addEventListener('click', async event => {
      const button = event.currentTarget as HTMLButtonElement;
      if (state.installedApps.length >= 20 || editor.value.length > 200_000) {
        toast(t('Limit: 20 apps and 200,000 characters per app', 'الحد: ٢٠ تطبيقاً و٢٠٠ ألف حرف لكل تطبيق')); return;
      }
      const name = window.prompt(t('Name your app (up to 60 characters)', 'اسم التطبيق (حتى ٦٠ حرفاً)'), t('My app', 'تطبيقي'))?.trim().slice(0, 60);
      if (!name) return;
      if (!window.confirm(t('Install this HTML? Only install code you trust. It may use the network. Apps may store local data via Nova.storage.', 'تثبيت هذا الكود؟ ثبّت الكود الموثوق فقط. قد يستخدم الشبكة، ويمكنه حفظ بيانات محلية عبر Nova.storage.'))) return;
      button.disabled = true;
      const app = { id: `app-${Date.now()}-${Math.random().toString(36).slice(2)}`, name, html: editor.value };
      state.installedApps.push(app);
      const success = await save();
      if (!success) {
        state.installedApps = state.installedApps.filter(item => item.id !== app.id);
        button.disabled = false; return;
      }
      selectedAppId = app.id;
      if (body.isConnected) { renderShell(); openApp('custom'); }
      if (storage.name === 'Memory') toast(t('Installed for this session only', 'مثبت لهذه الجلسة فقط'));
    });
    controls.querySelector('[data-export]')!.addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([editor.value], { type: 'text/html;charset=utf-8' }));
      const link = document.createElement('a'); link.href = url; link.download = 'nova-project.html'; link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    controls.querySelector('[data-import]')!.addEventListener('click', () => controls.querySelector<HTMLInputElement>('input')!.click());
    controls.querySelector<HTMLInputElement>('input')!.addEventListener('change', event => {
      const fileInput = event.currentTarget as HTMLInputElement;
      const file = fileInput.files?.[0];
      if (!file) return;
      if (file.size > 1024 * 1024) { toast(t('File exceeds 1 MB', 'يتجاوز الملف ١ ميغابايت')); fileInput.value = ''; return; }
      const revision = editorRevision;
      void file.text().then(text => {
        if (!body.isConnected) return;
        if (revision !== editorRevision) { toast(t('Import cancelled because the editor changed', 'أُلغي الاستيراد لأن المحرر تغير')); return; }
        editorRevision++; editor.value = text; state.studioHtml = text; save();
        toast(t('Imported. Run preview to view it.', 'تم الاستيراد. شغّل المعاينة لعرضه.'));
      }).catch(() => toast(t('Could not read file', 'تعذرت قراءة الملف')));
      fileInput.value = '';
    });
    const run = () => { frame.srcdoc = editor.value; }; body.querySelector('.run-button')!.addEventListener('click', run); run();
  } else if (app === 'settings') {
    body.innerHTML = `<div class="app-intro"><span class="section-kicker">${t('MAKE IT YOURS', 'اجعلها لك')}</span><h2>${t('A space that feels like you.', 'مساحة تشبهك.')}</h2><p>${t('A few simple ways to make this space your own.', 'طرق بسيطة لتخصيص مساحتك.')}</p></div><div class="setting-row"><div><strong>${t('Appearance', 'المظهر')}</strong><p>${t('Choose a light or dark workspace.', 'اختر مظهراً فاتحاً أو داكناً.')}</p></div><select id="theme" aria-label="${t('Appearance', 'المظهر')}"><option value="light">${t('Light', 'فاتح')}</option><option value="dark">${t('Dark', 'داكن')}</option></select></div><div class="setting-row"><div><strong>${t('Language', 'اللغة')}</strong><p>${t('Change the language and reading direction.', 'تغيير اللغة واتجاه القراءة.')}</p></div><select id="language" aria-label="${t('Language', 'اللغة')}"><option value="en">English</option><option value="ar">العربية</option></select></div><div class="setting-row"><div><strong>${t('Storage', 'التخزين')}</strong><p>${t('Your notes and tasks stay on this device.', 'تبقى ملاحظاتك ومهامك على هذا الجهاز.')}</p></div><span class="storage-label">${storage.name}</span></div>${storage.name === 'Memory' ? `<p class="warning">${t('Persistent storage is unavailable. Changes will be lost when this page closes.', 'التخزين الدائم غير متاح. ستفقد التغييرات عند إغلاق الصفحة.')}</p>` : ''}`;
    const theme = body.querySelector<HTMLSelectElement>('#theme')!; theme.value = state.theme;
    theme.addEventListener('change', () => { state.theme = theme.value === 'dark' ? 'dark' : 'light'; save(); renderShell(); openApp('settings'); });
    const language = body.querySelector<HTMLSelectElement>('#language')!; language.value = state.language;
    language.addEventListener('change', () => { state.language = language.value === 'ar' ? 'ar' : 'en'; save(); renderShell(); openApp('settings'); });
  } else {
    body.innerHTML = `<div class="app-intro"><span class="section-kicker">${NAME.toUpperCase()} / 0.1</span><h2>${t('A little space of your own.', 'مساحة صغيرة خاصة بك.')}</h2><p>${t('An early, offline-capable browser workspace. Notes, tasks, calculator, settings, and a sandboxed HTML preview are available today.', 'مساحة عمل مبكرة للمتصفح تدعم العمل دون اتصال. تتوفر حالياً الملاحظات والمهام والآلة الحاسبة والإعدادات ومعاينة HTML المعزولة.')}</p><p>${t('This is not a native operating system. Browser storage may be cleared by the browser or user.', 'هذا ليس نظام تشغيل أصلياً. قد يحذف المتصفح أو المستخدم بيانات التخزين.')}</p></div>`;
  }
}
renderShell();
if (storageReadFailed) toast(t('Storage could not be read; changes cannot be saved', 'تعذرت قراءة التخزين؛ لا يمكن حفظ التغييرات'));
window.addEventListener('online', updateStatus); window.addEventListener('offline', updateStatus);
window.addEventListener('keydown', event => {
  if (!current) return;
  if (event.key === 'Escape') { closeApp(); return; }
  if (event.key !== 'Tab') return;
  const dialog = root!.querySelector<HTMLElement>('.window');
  if (!dialog) return;
  const items = Array.from(dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])',
  )).filter(item => item.getClientRects().length > 0);
  const first = items[0]; const last = items[items.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
    event.preventDefault(); last.focus();
  } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
    event.preventDefault(); first.focus();
  }
});
if (import.meta.env.PROD && import.meta.env.MODE !== 'single' && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  {
    void navigator.serviceWorker.register('./sw.js', { scope: './' }).then(registration => {
      const showUpdate = () => {
        if (!registration.waiting || !navigator.serviceWorker.controller) return;
        const el = root!.querySelector<HTMLDivElement>('#toast'); if (!el) return;
        el.innerHTML = `${t('Update ready', 'تحديث جاهز')} <button id="update-now">${t('Reload', 'إعادة التحميل')}</button>`; el.classList.add('visible');
        el.querySelector('#update-now')?.addEventListener('click', () => registration.waiting?.postMessage('SKIP_WAITING'));
      };
      showUpdate(); registration.addEventListener('updatefound', () => registration.installing?.addEventListener('statechange', showUpdate));
      let refreshing = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!refreshing) { refreshing = true; location.reload(); } });
    }).catch(() => { /* The workspace remains usable without offline caching. */ });
  }
}
}
void boot();
