/* =============================================================
   site.js · 全站共用的三个小功能（一般不用改）
   1. 导航：一行放得下就显示链接，放不下就收进 “Menu” 按钮
   2. Projects 页：按 competency 标签筛选作品（自动读取卡片上的标签）
   3. 本地预览助手：只在你自己电脑上打开时出现，标出还没替换的示例内容
   ============================================================= */

initNav();
initFilter();
initTodoHelper();


/* ── 1. 导航 ──
   默认是窄屏样式（Menu 按钮 + 弹出菜单），这样没有 JS 也能用。
   这里量一下 “名字 + 所有链接” 一行放不放得下，放得下就切成一行链接。
   隐藏页面、改名字、放大字号之后会自动重新判断，不需要设断点。 */
function initNav() {
  const header = document.querySelector('.site-header');
  const inner = header?.querySelector('.header-inner');
  const menu = header?.querySelector('#site-menu');
  if (!header || !inner || !menu) return;

  // 不支持 popover 的旧浏览器由 CSS 处理（始终显示一行可换行的链接）
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) return;

  let wide = false;
  let lastWidth = 0;

  function update() {
    const width = header.clientWidth;

    // 收起状态下，只有头部变宽时才需要重新量
    if (!wide && width <= lastWidth) {
      lastWidth = width;
      return;
    }
    lastWidth = width;

    const wasOpen = menu.matches(':popover-open');
    header.classList.add('is-measuring', 'is-wide');
    menu.removeAttribute('popover');

    wide = inner.scrollWidth <= inner.clientWidth;

    if (!wide) {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      if (wasOpen) menu.showPopover();
    }

    requestAnimationFrame(() => header.classList.remove('is-measuring'));
  }

  const observer = new ResizeObserver(update);
  observer.observe(header);
  observer.observe(menu);
}


/* ── 2. 按 competency 筛选 ──
   页面上需要有 <search data-filter> 和 [data-filter-items] 两个容器。
   筛选按钮根据每张 .artifact 卡片里的 .tag 文字自动生成，
   所以新增作品、新增标签都不用改这里。 */
function initFilter() {
  const bar = document.querySelector('[data-filter]');
  const grid = document.querySelector('[data-filter-items]');
  if (!bar || !grid) return;

  const items = [...grid.querySelectorAll('.artifact')];
  const tagsOf = (item) =>
    [...item.querySelectorAll('.tag')].map((tag) => tag.textContent.trim());
  const allTags = [...new Set(items.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b));
  if (allTags.length < 2) return;

  const list = bar.querySelector('.filter-list');
  const status = bar.querySelector('.filter-status');
  const noun = bar.dataset.filter || 'items';
  const buttons = [];

  for (const value of ['', ...allTags]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'chip';
    button.textContent = value || 'All';
    button.addEventListener('click', () => apply(value));
    buttons.push({ button, value });

    const li = document.createElement('li');
    li.append(button);
    list.append(li);
  }

  function apply(selected) {
    let shown = 0;
    for (const item of items) {
      const match = !selected || tagsOf(item).includes(selected);
      item.hidden = !match;
      if (match) shown += 1;
    }
    for (const { button, value } of buttons) {
      button.setAttribute('aria-pressed', String(value === selected));
    }
    status.textContent = selected
      ? `Showing ${shown} of ${items.length} ${noun} tagged “${selected}”`
      : `Showing all ${items.length} ${noun}`;
  }

  apply('');
  bar.hidden = false;
}


/* ── 3. 本地预览助手 ──
   只在 file:// 或 localhost 打开时出现；部署到 GitHub Pages 后访客看不到。
   页面上每个带 data-todo="提示" 的元素都算一处 “待替换”。
   换成你自己的内容后，把那个元素上的 data-todo="…" 整个删掉，数字就会减少。 */
function initTodoHelper() {
  const { protocol, hostname } = window.location;
  const isLocal =
    protocol === 'file:' ||
    ['localhost', '127.0.0.1', '[::1]'].includes(hostname) ||
    hostname.endsWith('.localhost');
  if (!isLocal) return;

  // 被 style.css 顶部「内容开关」隐藏的部分访客看不到，单独计数
  const isShown = (el) => (el.checkVisibility ? el.checkVisibility() : el.getClientRects().length > 0);
  const all = [...document.querySelectorAll('[data-todo]')];
  const visible = all.filter(isShown);
  const hiddenCount = all.length - visible.length;
  const hiddenNote = hiddenCount ? `（另有 ${hiddenCount} 处在隐藏的部分）` : '';

  const badge = document.createElement('button');
  badge.type = 'button';
  badge.className = 'todo-badge';
  badge.lang = 'zh-CN';

  if (visible.length === 0) {
    badge.textContent = hiddenCount
      ? `✅ 显示出来的部分可以发布${hiddenNote}`
      : '✅ 本页没有待替换的内容了';
    badge.addEventListener('click', () => badge.remove());
  } else {
    badge.textContent = `✏️ 本页还有 ${visible.length} 处待替换${hiddenNote} · 点我标出`;
    badge.setAttribute('aria-pressed', 'false');
    badge.addEventListener('click', () => {
      const on = document.documentElement.classList.toggle('show-todo');
      badge.setAttribute('aria-pressed', String(on));
      if (on) visible[0].scrollIntoView({ block: 'center' });
    });
  }

  document.body.append(badge);
}
