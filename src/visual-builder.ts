export type ComponentKind = 'heading' | 'text' | 'counter';
export interface VisualComponent { kind: ComponentKind; text: string }

function escapeText(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

/** Creates a self-contained page from a deliberately limited visual model. */
export function buildVisualHtml(components: readonly VisualComponent[], color: string): string {
  const safeColor = /^#[0-9a-f]{6}$/i.test(color) ? color : '#435d4b';
  const content = components.map(component => {
    const text = escapeText(component.text.slice(0, 300));
    if (component.kind === 'heading') return `    <h1>${text}</h1>`;
    if (component.kind === 'text') return `    <p>${text}</p>`;
    return `    <section class="counter"><p>${text}</p><output aria-live="polite">0</output><div><button type="button" data-step="-1">−</button><button type="button" data-step="1">+</button><button type="button" data-reset>Reset</button></div></section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My Nova app</title>
  <style>
    body { margin: 0; padding: 24px; font: 16px/1.6 system-ui, sans-serif; color: #263c30; background: #f7f8f3; }
    main { max-width: 600px; margin: auto; }
    button { min-width: 44px; min-height: 44px; padding: 8px 14px; margin: 4px; border: 0; border-radius: 8px; color: white; background: ${safeColor}; font: inherit; }
    output { display: block; font-size: 2rem; }
  </style>
</head>
<body>
  <main>
${content}
  </main>
  <script>
    document.querySelectorAll('.counter').forEach(async (counter, index) => {
      let value = 0;
      const output = counter.querySelector('output');
      const buttons = counter.querySelectorAll('button');
      const storage = window.Nova?.storage;
      const key = 'counter-' + index;
      buttons.forEach(button => { button.disabled = true; });
      if (storage) {
        try {
          const saved = await storage.get(key);
          if (saved !== null && Number.isFinite(Number(saved))) value = Number(saved);
        } catch { output.setAttribute('title', 'Could not load saved value'); }
      }
      output.textContent = String(value);
      buttons.forEach(button => { button.disabled = false; });
      function update() {
        output.textContent = String(value);
        if (storage) storage.set(key, String(value)).catch(() => { output.setAttribute('title', 'Could not save'); });
      }
      counter.querySelectorAll('[data-step]').forEach(button => {
        button.addEventListener('click', () => { value += Number(button.dataset.step); update(); });
      });
      counter.querySelector('[data-reset]').addEventListener('click', () => { value = 0; update(); });
    });
  </script>
</body>
</html>`;
}

export function mountVisualBuilder(
  container: HTMLElement,
  language: 'en' | 'ar',
  onChange: (html: string) => void,
): void {
  const ar = language === 'ar';
  const t = (en: string, arabic: string) => ar ? arabic : en;
  const components: VisualComponent[] = [
    { kind: 'heading', text: t('My app', 'تطبيقي') },
    { kind: 'text', text: t('Welcome to my app.', 'مرحباً بك في تطبيقي.') },
  ];
  let color = '#435d4b';
  container.innerHTML = `<div class="visual-toolbar">
    <button type="button" data-add="heading">${t('Add heading', 'إضافة عنوان')}</button>
    <button type="button" data-add="text">${t('Add text', 'إضافة نص')}</button>
    <button type="button" data-add="counter">${t('Add counter', 'إضافة عداد')}</button>
    <label>${t('Accent', 'اللون')} <input type="color" value="#435d4b"></label>
  </div><div class="visual-components"></div>`;
  const list = container.querySelector<HTMLElement>('.visual-components')!;
  const update = () => onChange(buildVisualHtml(components, color));
  const draw = () => {
    list.replaceChildren();
    components.forEach((component, index) => {
      const row = document.createElement('div');
      row.className = 'visual-component';
      const label = document.createElement('label');
      label.textContent = component.kind === 'heading' ? t('Heading', 'عنوان') : component.kind === 'text' ? t('Text', 'نص') : t('Counter label', 'عنوان العداد');
      const field = document.createElement('input');
      field.value = component.text; field.maxLength = 300;
      field.addEventListener('input', () => { component.text = field.value; update(); });
      label.append(field); row.append(label);
      const actions: Array<[string, string, () => void, boolean]> = [
        ['↑', t('Move up', 'نقل للأعلى'), () => { [components[index - 1], components[index]] = [components[index], components[index - 1]]; }, index === 0],
        ['↓', t('Move down', 'نقل للأسفل'), () => { [components[index + 1], components[index]] = [components[index], components[index + 1]]; }, index === components.length - 1],
        ['×', t('Remove', 'حذف'), () => { components.splice(index, 1); }, false],
      ];
      actions.forEach(([text, title, action, disabled]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.textContent = text; button.title = title;
        button.setAttribute('aria-label', title); button.disabled = disabled;
        button.addEventListener('click', () => { action(); draw(); update(); });
        row.append(button);
      });
      list.append(row);
    });
  };
  container.querySelectorAll<HTMLButtonElement>('[data-add]').forEach(button => {
    button.addEventListener('click', () => {
      if (components.length >= 30) return;
      const kind = button.dataset.add as ComponentKind;
      const text = kind === 'heading' ? t('New heading', 'عنوان جديد') : kind === 'text' ? t('New text', 'نص جديد') : t('Counter', 'عداد');
      components.push({ kind, text }); draw(); update();
    });
  });
  container.querySelector<HTMLInputElement>('input[type=color]')!.addEventListener('input', event => {
    color = (event.currentTarget as HTMLInputElement).value; update();
  });
  draw(); update();
}
