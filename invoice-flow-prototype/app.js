/* app.js —— App Shell：hash 路由 / 全局状态 / 弹窗 / Toast / 图标替换
   关键顺序：先 window.App = api 再调 init()，否则首次 route() 时 App 未定义（首页白屏根因）。
   route() 内含自愈：预览环境若重置 window.App，重新挂回 api 并写入 DOM expando。 */
(function () {
  var Views = window.Views;
  var iconSVGFn = window.iconSVG;
  var ic = function (name, size) { return iconSVGFn(name, size); };

  var PAGES = {
    dashboard: { title: '财务工作台看板', sub: '财务主管 / 应付会计 · 关键指标、待办、账龄与异常预警', act: '生成风险周报草稿' },
    pool: { title: '统一发票池', sub: '全渠道收票 · 自动验真查重 · 占用状态一目了然' },
    ledger: { title: '预付催收台账', sub: '交票期限 = 付款日 + 15 天 · 催收留痕与自动升级' },
    submit: { title: '员工提单配票', sub: '报销一票一报 · 预付月结分次核销 · 校验前置拦截' },
    review: { title: '财务审核台', sub: '审批通过自动生成凭证并回写 ERP' },
    match: { title: '月结匹配台', sub: '预付对冲 / 月结对账 · 差异与补挂闭环' },
    alert: { title: '预警与配置', sub: '预警处置 · 催收节奏 · 合规规则 · 权限留痕' },
    assistant: { title: '发票小助手', sub: '接入发票池与台账的对话式助手（演示）' }
  };

  var state = {
    page: 'dashboard',
    pool: { status: 'all', dup: 'all', q: '', demo: null },
    ledger: { aging: 'all' },
    p4: { tab: 'ticket', invId: null },
    p4Draft: false,
    lastDraftNote: '',
    riskWeeklySeed: false,
    review: { tab: 'pending', sel: 'r1' },
    p6: {},
    p7: { tab: 'alerts' },
    p8: { channel: 'wx' }
  };

  var money = function (n) { return '¥' + Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  /* ---------- Modal ---------- */
  function openModal(opts) {
    closeModal();
    var host = document.getElementById('modal-root');
    if (!host) return;
    host.innerHTML = '<div class="modal-mask"><div class="modal' + (opts && opts.wide ? ' wide' : '') + '">' +
      '<div class="modal-h"><h3>' + (opts && opts.ic ? iconSVGFn(opts.ic, 15) : '') + ((opts && opts.title) || '') + '</h3>' +
      '<button class="modal-x" data-modal-close>' + iconSVGFn('x', 15) + '</button></div>' +
      '<div class="modal-b">' + ((opts && opts.body) || '') + '</div>' +
      (opts && opts.foot ? '<div class="modal-f">' + opts.foot + '</div>' : '') +
      '</div></div>';
    var mask = host.querySelector('.modal-mask');
    if (mask) mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });
    var x = host.querySelector('[data-modal-close]');
    if (x) x.addEventListener('click', closeModal);
  }
  function closeModal() {
    var host = document.getElementById('modal-root');
    if (host) host.innerHTML = '';
  }

  /* ---------- Toast ---------- */
  function toast(msg, type) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'ok');
    el.innerHTML = iconSVGFn(type === 'warn' ? 'alert-triangle' : type === 'err' ? 'circle-alert' : 'circle-check', 15) + '<span>' + msg + '</span>';
    root.appendChild(el);
    setTimeout(function () { el.classList.add('out'); }, 2200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2600);
  }

  /* ---------- 渲染 ---------- */
  function renderNav() {
    document.querySelectorAll('.nav-item').forEach(function (el) {
      el.classList.toggle('active', el.dataset.nav === state.page);
    });
  }

  function renderTopbar() {
    var p = PAGES[state.page] || PAGES.dashboard;
    var t = document.getElementById('page-title');
    var s = document.getElementById('page-sub');
    if (t) t.textContent = p.title;
    if (s) s.textContent = p.sub;
    var extra = document.getElementById('tb-extra');
    if (extra) extra.innerHTML = p.act ? '<button class="tb-extra-btn" data-tb-act="weekly">' + iconSVGFn('sparkles', 14) + p.act + '</button>' : '';
  }

  function renderView() {
    var root = document.getElementById('view-root');
    if (!root) return;
    root.innerHTML = Views.skeletonPage(PAGES[state.page].title);
    setTimeout(function () {
      try {
        /* 二次自愈：异步间隙里全局可能被预览环境重置 */
        if (window.App !== api) { window.App = api; document.documentElement.__app = api; }
        Views[state.page](root);
      } catch (err) {
        root.innerHTML = '<div class="view"><div class="banner banner-danger">' + iconSVGFn('circle-alert', 16) +
          '<span>视图渲染出错：' + ((err && err.message) || err) + '</span></div></div>';
      }
    }, 50);
  }

  /* ---------- 路由 ---------- */
  function route() {
    if (window.App !== api) { window.App = api; document.documentElement.__app = api; }
    var key = (location.hash || '').replace(/^#\/?/, '') || 'dashboard';
    if (!PAGES[key]) key = 'dashboard';
    state.page = key;
    document.body.dataset.page = key;
    renderNav();
    renderTopbar();
    renderView();
  }

  function navigate(key) {
    if (!PAGES[key]) key = 'dashboard';
    if (location.hash === '#/' + key) { route(); return; }
    location.hash = '#/' + key;
  }

  /* ---------- 初始化 ---------- */
  function init() {
    document.querySelectorAll('[data-icon]').forEach(function (el) {
      el.outerHTML = iconSVGFn(el.dataset.icon);
    });

    /* 全局导航委托：data-nav / data-nav-jump / 顶栏动作 */
    document.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      var nav = e.target.closest('[data-nav]');
      if (nav) { navigate(nav.dataset.nav); return; }
      var jump = e.target.closest('[data-nav-jump]');
      if (jump) { navigate(jump.dataset.navJump); return; }
      var tb = e.target.closest('[data-tb-act]');
      if (tb) {
        state.riskWeeklySeed = true;
        toast('已生成风险周报草稿，正在打开小助手…', 'ok');
        navigate('assistant');
        return;
      }
    });

    window.addEventListener('hashchange', route);
    route();
  }

  var api = {
    state: state, PAGES: PAGES,
    navigate: navigate, route: route, renderView: renderView,
    renderTopbar: renderTopbar, renderNav: renderNav,
    openModal: openModal, closeModal: closeModal,
    toast: toast, money: money
  };

  window.App = api;
  document.documentElement.__app = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
