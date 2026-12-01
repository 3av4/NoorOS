export type TemplateId = 'welcome' | 'counter' | 'checklist';

export interface StudioTemplate {
  id: TemplateId;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
}

export const studioTemplates: readonly StudioTemplate[] = [
  {
    id: 'welcome', name: 'Welcome page', nameAr: 'صفحة ترحيب',
    description: 'A simple page to customize.', descriptionAr: 'صفحة بسيطة قابلة للتخصيص.',
  },
  {
    id: 'counter', name: 'Counter', nameAr: 'عداد',
    description: 'A counter with increment, decrement and reset.',
    descriptionAr: 'عداد بزيادة وإنقاص وإعادة ضبط.',
  },
  {
    id: 'checklist', name: 'Checklist', nameAr: 'قائمة',
    description: 'A temporary checklist for the current preview.',
    descriptionAr: 'قائمة مؤقتة لجلسة المعاينة الحالية.',
  },
];

function escapeText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/** Generates standalone HTML; preview data is intentionally not persisted. */
export function createTemplate(id: TemplateId, title: string): string {
  const safeTitle = escapeText(title.trim().slice(0, 100) || 'My app');
  const content: Record<TemplateId, string> = {
    welcome: '<p>Make this page your own by editing its HTML and styles.</p>',
    counter: `<p>Keep track of a number during this preview.</p>
    <output id="value" aria-live="polite">0</output>
    <div><button id="decrease">−</button><button id="increase">+</button><button id="reset">Reset</button></div>
    <script>
      let count = 0;
      const output = document.querySelector('#value');
      function update() { output.textContent = String(count); }
      document.querySelector('#decrease').onclick = () => { count--; update(); };
      document.querySelector('#increase').onclick = () => { count++; update(); };
      document.querySelector('#reset').onclick = () => { count = 0; update(); };
    </script>`,
    checklist: `<p>This list is temporary and resets when the preview reloads.</p>
    <form><label for="item">New item</label><input id="item" maxlength="200" required><button>Add</button></form>
    <ul id="list"></ul>
    <script>
      const form = document.querySelector('form');
      const input = document.querySelector('#item');
      const list = document.querySelector('#list');
      form.onsubmit = event => {
        event.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const item = document.createElement('li');
        const label = document.createElement('label');
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        label.append(checkbox, document.createTextNode(' ' + text));
        const remove = document.createElement('button');
        remove.type = 'button'; remove.textContent = 'Remove';
        remove.onclick = () => item.remove();
        item.append(label, remove); list.append(item); input.value = '';
      };
    </script>`,
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>
  <style>
    body { font: 16px/1.6 system-ui, sans-serif; color: #344b3d; background: #f5f7f0; margin: 0; padding: 24px; }
    main { max-width: 560px; margin: auto; }
    button, input { font: inherit; min-height: 44px; padding: 8px 12px; margin: 4px; }
    button { color: white; background: #435d4b; border: 0; border-radius: 8px; cursor: pointer; }
    output { display: block; font-size: 2rem; }
    li { margin: 8px 0; }
  </style>
</head>
<body>
  <main>
    <h1>${safeTitle}</h1>
    ${content[id]}
  </main>
</body>
</html>`;
}
