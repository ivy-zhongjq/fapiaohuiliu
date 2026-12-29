/* app.js · 状态 / 路由 / 壳层交互（hash 路由，导航切换不刷新） */
window.App = (function () {
  const Views = window.Views;       /* 求值时捕获 */
  const iconSVGFn = window.iconSVG; /* 求值时捕获 */
  const state = { page: 'dashboard' };
  const PAGES = {
    dashboard: { title: '财务工作台看板', sub: '财务主管 / 应付会计 · 关键指标、待办、账龄与异常预警', act: { label: '生成风险周报草稿', icon: 'sparkles' } },
    pool: { title: '统一发票池', sub: '财务 · 发票检索、验真 / 查重状态、原件预览与关联业务单' },
    ledger: { title: '预付款催收台账', sub: '财务 / 部门负责人 · 挂账明细、应交票期限、账龄与催办操作' },
    submit: { title: '员工提单配票', sub: '业务员工 · 选业务单、取票上传、校验提示与提交' },
    review: { title: '财务审核台', sub: '应付 / 费用会计 · 待审列表、发票要素、匹配结果与凭证预览' },
    match: { title: '月结匹配台', sub: '应付会计 · 三单匹配结果、差异标记、对账确认' },
    alert: { title: '预警与基础配置', sub: '财务主管 / 管理员 · 异常发票、催办规则、期限、禁报类目、权限' },
    assistant: { title: '发票小助手', sub: '全员（按角色呈现能力）· 对话交票、要素预填、问答与建议 · 企微 / 控制台双通道' },
  };

  /* ---------- 基础工具 ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '¥' + Number(n || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const ic = (name, size) => iconSVGFn(name, size);

  /* ---------- 骨架屏 ---------- */
  const skeletonRows = (n) => Array.from({ length: n }, () => '<div class="skel-row"></div>').join('');
  const skeletonPage = () => `
    <div class="view">
      <div class="grid g-kpi">${Array.from({ length: 4 }, () => '<div class="card" style="height:104px"><div class="skel skel-line" style="width:40%"></div><div class="skel skel-line" style="width:60%;height:20px"></div></div>').join('')}</div>
      <div class="card" style="margin-top:16px"><div class="skel skel-line" style="width:30%"></div>${skeletonRows(5)}</div>
    </div>`;

  const kpiCard = (icon, label, valHTML, foot, jump) => `
    <div class="card kpi clickable" data-jump="${jump}">
      <div class="kpi-top"><span class="kpi-label">${esc(label)}</span><span class="kpi-ic">${ic(icon, 15)}</span></div>
      <div class="kpi-val num">${valHTML}</div>
      <div class="kpi-foot">${esc(foot)}</div>
    </div>`;

  /* ---------- Toast ---------- */
  function toast(msg, type) {
    const root = document.getElementById('toast-root');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'ok');
    const icon = type === 'warn' ? 'alert-triangle' : type === 'err' ? 'circle-x' : 'circle-check';
    el.innerHTML = ic(icon, 15) + '<span>' + esc(msg) + '</span>';
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2600);
  }

  /* ---------- 弹窗 ---------- */
  function modal(opt) {
    const root = document.getElementById('modal-root');
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.innerHTML = `
      <div class="modal ${opt.wide ? 'wide' : ''}" role="dialog" aria-modal="true">
        <div class="modal-h"><h3>${opt.icon ? ic(opt.icon, 15) : ''}${esc(opt.title || '')}</h3><button class="modal-x" data-close>${ic('x', 15)}</button></div>
        <div class="modal-b">${opt.body || ''}</div>
        ${opt.footer ? `<div class="modal-f">${opt.footer}</div>` : ''}
      </div>`;
    root.appendChild(mask);
    const close = () => mask.remove();
    mask.addEventListener('click', (e) => { if (e.target === mask || e.target.closest('[data-close]')) close(); });
    document.addEventListener('keydown', function escKey(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', escKey); } });
    if (opt.onMount) opt.onMount(mask.querySelector('.modal'));
    return { el: mask, close };
  }
  const closeModal = () => document.querySelector('.modal-mask') && document.querySelector('.modal-mask').remove();

  function confirm(opt) {
    modal({
      title: opt.title, icon: opt.icon || 'circle-alert',
      body: `<div style="font-size:13.5px;line-height:1.8;color:var(--text)">${opt.body || ''}</div>`,
      footer: `<button class="btn btn-outline" data-close>取消</button>
               <button class="btn ${opt.danger ? 'btn-danger' : 'btn-primary'}" id="cfm-ok">${esc(opt.okText || '确认')}</button>`,
      onMount: (m) => m.querySelector('#cfm-ok').addEventListener('click', () => { closeModal(); opt.onOk && opt.onOk(); }),
    });
  }

  /* ---------- 路由 ---------- */
  function navigate(key) { location.hash = '#/' + key; }

  function route() {
    if (window.App !== api) window.App = api; /* 自愈：极端环境下全局被重置时重建引用 */
    let key = (location.hash || '').replace(/^#\//, '') || 'dashboard';
    if (!PAGES[key] || !Views[key]) key = 'dashboard';
    state.page = key;
    document.body.dataset.page = key;
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.nav === key));
    const p = PAGES[key];
    document.getElementById('page-title').textContent = p.title;
    document.getElementById('page-sub').textContent = p.sub;
    const extra = document.getElementById('tb-extra');
    extra.innerHTML = p.act ? `<button class="tb-extra-btn" id="tb-act">${ic(p.act.icon, 14)}${esc(p.act.label)}</button>` : '';
    if (p.act) extra.querySelector('#tb-act').addEventListener('click', () => {
      toast('周报草稿已生成：逾期挂账 ¥86.4 万 · 异常票 7 张 · 回流率 92%（待人工定稿发布）', 'ok');
    });
    Views[key](document.getElementById('view-root'));
    window.scrollTo(0, 0);
  }

  function init() {
    document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = iconSVG(el.dataset.icon); });
    document.querySelectorAll('.nav-item').forEach(b => b.addEventListener('click', () => navigate(b.dataset.nav)));
    document.addEventListener('click', (e) => {
      const j = e.target.closest('[data-nav-jump]');
      if (j) navigate(j.dataset.navJump);
    });
    window.addEventListener('hashchange', route);
    route();
  }

  /* 关键：先挂载 window.App，再启动路由，否则首次 route() 时 App 为 undefined */
  const api = { state, esc, money, ic, kpiCard, skeletonPage, skeletonRows, modal, confirm, closeModal, toast, navigate, init, route };
  window.App = api;
  document.documentElement.__app = api; /* DOM expando 兜底：全局被重置时视图仍可取回 App */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
