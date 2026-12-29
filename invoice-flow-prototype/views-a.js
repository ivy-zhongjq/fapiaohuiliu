/* views-a.js —— 视图 P1-P4：财务工作台 / 统一发票池 / 预付催收台账 / 员工提单配票
   闭包捕获跨脚本全局（Views/DB/API），App 通过 A() 动态取（含 DOM expando 兜底），
   规避远端预览环境重置 window 全局导致的 undefined 报错 */
window.Views = window.Views || {};
(function () {
  var Views = window.Views;
  var DB = window.DB;
  var API = window.API;
  var A = function () { return window.App || document.documentElement.__app; };
  var S = function () { return A().state; };
  var ic = function (n, s) { return window.iconSVG(n, s || 14); };
  var money = function (n) { return '¥' + Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var wan = function (n) { return (n / 10000).toFixed(1) + '万'; };
  function mounted(root) { return root && typeof root.querySelectorAll === 'function'; }

  /* ---------- 骨架屏 ---------- */
  Views.skeletonPage = function (title) {
    return '<div class="view"><div class="grid g-kpi" style="margin-bottom:16px">' +
      '<div class="card skel-row"></div><div class="card skel-row"></div><div class="card skel-row"></div><div class="card skel-row"></div>' +
      '</div><div class="card"><div class="skel-line skel" style="width:32%"></div><div class="skel-line skel" style="width:70%"></div>' +
      '<div class="skel-line skel" style="width:56%"></div><div class="skel-line skel" style="width:64%"></div></div>' +
      '<p style="font-size:12px;color:var(--text-sub);margin-top:10px">正在加载' + (title || '') + '…</p></div>';
  };

  /* ================= P1 财务工作台 ================= */
  Views.dashboard = function (root) {
    var db = DB;
    var kpis = db.kpis.map(function (k) {
      return '<div class="card kpi' + (k.page ? ' clickable' : '') + '" ' + (k.page ? 'data-nav="' + k.page + '"' : '') + '>' +
        '<div class="kpi-top"><span class="kpi-label">' + k.label + '</span>' +
        '<span class="kpi-ic">' + ic(k.ic, 15) + '</span></div>' +
        '<div class="kpi-val num">' + k.val + '<small>' + k.unit + '</small></div>' +
        '<div class="kpi-foot">' + k.foot + '</div></div>';
    }).join('');

    var C = 326.73, dash = (C * db.reflux.rate / 100).toFixed(1);
    var donut =
      '<svg class="donut-c" width="120" height="120" viewBox="0 0 120 120">' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="rgba(47,107,79,.12)" stroke-width="12"/>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#2F6B4F" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + C.toFixed(1) + '"/></svg>';

    var trendPts = [82, 84, 85.9, 86.4].map(function (v, i) { return (i * 62 + 4) + ',' + (44 - (v - 80) * 8); }).join(' ');

    var maxAmt = Math.max.apply(null, db.aging.map(function (a) { return a.amount; }));
    var bars = db.aging.map(function (a) {
      return '<div class="bar-row"><span class="bar-lbl">' + a.label + '</span>' +
        '<div class="bar-track"><div class="bar-fill ' + a.cls + '" style="width:' + Math.round(a.amount / maxAmt * 100) + '%"></div></div>' +
        '<span class="bar-val"><b>' + wan(a.amount) + '</b> · ' + a.count + ' 张</span></div>';
    }).join('');

    var todoRows = db.todos.map(function (t) {
      return '<button class="alert-row" data-nav="' + t.page + '" style="width:100%;text-align:left;background:none">' +
        '<span class="alert-ic ' + (t.tagCls === 'tag-danger' ? 'red' : t.tagCls === 'tag-partner' ? 'amber' : 'gray') + '">' + ic(t.tag === '催收' ? 'flag' : t.tag === '审批' ? 'clipboard-check' : t.tag === '核销' ? 'scale' : 'shield-alert', 16) + '</span>' +
        '<span class="alert-main"><span class="l1">' + t.title + '</span><span class="l2">' + t.sub + '</span></span>' +
        '<span class="tag ' + t.tagCls + '">' + t.tag + '</span>' + ic('chevron-right', 14) + '</button>';
    }).join('');

    var alertRows = db.alerts.slice(0, 4).map(function (a) {
      return '<div class="alert-row">' +
        '<span class="alert-ic ' + (a.level === 'high' ? 'red' : 'amber') + '">' + ic(a.ic, 16) + '</span>' +
        '<span class="alert-main"><span class="l1">' + a.title + '</span><span class="l2">' + a.desc + '</span></span>' +
        '<button class="btn btn-ghost btn-sm" data-nav="' + a.page + '">去处理' + ic('arrow-right', 13) + '</button></div>';
    }).join('');

    var html =
      '<div class="view">' +
      '<div class="grid g-kpi" style="margin-bottom:16px">' + kpis + '</div>' +
      '<div class="grid g-2b" style="margin-bottom:16px">' +
      '<div class="card"><div class="card-h"><h3>' + ic('trending-up', 15) + '发票回流率</h3><span class="h-note">目标 90% · 截至 2026-12-19</span></div>' +
      '<div class="card-b"><div class="donut-wrap">' +
      '<div class="donut">' + donut +
      '<div class="donut-txt"><b class="num">' + db.reflux.rate + '<small style="font-size:13px">%</small></b><span>本月回流</span></div></div>' +
      '<ul class="donut-legend">' +
      '<li><span class="dot" style="background:var(--primary)"></span>已回流 110 张</li>' +
      '<li><span class="dot" style="background:rgba(47,107,79,.12)"></span>未回流 18 张</li>' +
      '<li><span class="dot" style="background:var(--partner)"></span>目标 90%</li></ul>' +
      '<div style="flex:1"><div class="mini-trend"><svg viewBox="0 0 194 48" preserveAspectRatio="none"><polyline points="' + trendPts + '" fill="none" stroke="#2F6B4F" stroke-width="1.75"/></svg></div>' +
      '<p class="h-note" style="margin-top:6px">近 4 周：82% → 84% → 85.9% → 86.4%</p></div>' +
      '</div></div></div>' +
      '<div class="card"><div class="card-h"><h3>' + ic('database', 15) + '账龄分布</h3><span class="h-note">按交票期限</span></div>' +
      '<div class="card-b">' + bars + '</div></div></div>' +
      '<div class="grid g-2b">' +
      '<div class="card"><div class="card-h"><h3>' + ic('list-checks', 15) + '今日待办</h3><span class="h-note">' + db.todos.length + ' 项</span></div>' +
      '<div class="card-b flush">' + todoRows + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>' + ic('bell', 15) + '风险预警</h3><button class="btn btn-ghost btn-sm" data-nav="alert">全部' + ic('chevron-right', 13) + '</button></div>' +
      '<div class="card-b flush">' + alertRows + '</div></div>' +
      '</div></div>';

    if (root) root.innerHTML = html;
    return html;
  };

  /* ================= P2 统一发票池 ================= */
  Views.pool = function (root) {
    var st = S().pool;
    var meta = DB.invoiceMeta;
    var q = (st.q || '').trim();

    function matchStatus(inv, k) {
      if (k === 'all') return true;
      if (k === 'dup') return inv.dup;
      return inv.status === k;
    }
    var rows = DB.invoices.filter(function (v) {
      return matchStatus(v, st.status) && (!q || v.no.indexOf(q) > -1 || v.supplier.indexOf(q) > -1 || v.item.indexOf(q) > -1);
    });

    var statusChips = [['all', '全部'], ['received', '待验真'], ['verified', '验真通过'], ['abnormal', '验真异常'], ['occupied', '已占用'], ['booked', '已入账'], ['dup', '疑似重复']].map(function (c) {
      return '<button class="chip' + (st.status === c[0] ? ' on' : '') + '" data-pf="' + c[0] + '">' + c[1] + '</button>';
    }).join('');

    var dupChips = [['all', '全部'], ['dup', '疑似重复'], ['clean', '无重复']].map(function (c) {
      return '<button class="chip' + (st.dup === c[0] ? ' on' : '') + '" data-df="' + c[0] + '">' + c[1] + '</button>';
    }).join('');

    var demoBtns = meta.demoStates.map(function (d) {
      return '<button class="' + (st.demo === d.key ? 'on' : '') + '" data-demo="' + d.key + '">' + d.label + '</button>';
    }).join('');

    /* 状态机条：演示态决定节点着色 */
    var demoIdx = { fresh: 2, verified: 3, dup: 2, abnormal: 2 };
    var cur = st.demo ? demoIdx[st.demo] : -1;
    var flowNodes = meta.steps.map(function (s, i) {
      var cls = '';
      if (st.demo === 'dup' && i === 2) cls = 'bad';
      else if (st.demo === 'abnormal' && i === 2) cls = 'bad';
      else if (cur >= 0 && i < cur) cls = 'done';
      else if (i === cur) cls = 'cur';
      return '<span class="fl-node ' + cls + '">' + s + '</span>';
    }).join('<span class="fl-arrow">→</span>');

    var demoBanner = '';
    if (st.demo === 'fresh') demoBanner = '<div class="banner banner-ok">' + ic('info', 16) + '<span><b>刚收到票</b>：供应商通过企业微信 / 邮箱交付，进入待验真队列，系统自动发起税务底账比对。</span></div>';
    if (st.demo === 'verified') demoBanner = '<div class="banner banner-ok">' + ic('shield-check', 16) + '<span><b>验真通过</b>：金额 / 抬头 / 税号与底账一致，发票进入可用池，可被业务单据占用与提单。</span></div>';
    if (st.demo === 'dup') demoBanner = '<div class="banner banner-warn">' + ic('alert-triangle', 16) + '<span><b>疑似重复</b>：与 7 天内同供应商发票连号 / 同金额，标记后提交时需二次确认，可一键比对原件。</span></div>';
    if (st.demo === 'abnormal') demoBanner = '<div class="banner banner-danger">' + ic('shield-alert', 16) + '<span><b>验真异常</b>：与税务底账不一致，锁定不可提单，支持人工核验后重试或退回供应商重开。</span></div>';

    var trs = rows.map(function (v) {
      var lb = meta.statusLabel[v.status];
      var ops =
        '<button class="btn btn-ghost btn-sm" data-inv="' + v.id + '">' + ic('eye', 13) + '查看</button>' +
        (v.status === 'abnormal' ? '<button class="btn btn-outline btn-sm" data-handle="' + v.id + '">处理</button>' : '');
      return '<tr data-inv="' + v.id + '"><td><span class="mono">' + v.no + '</span>' +
        (v.dup ? '<span class="tag tag-warn" style="margin-left:6px">疑似重复</span>' : '') +
        '<span class="sub">' + v.supplier + '</span></td>' +
        '<td class="ellipsis">' + v.item + '</td>' +
        '<td class="amt">' + money(v.amount) + '</td>' +
        '<td class="num">' + v.invoicedAt + '</td>' +
        '<td class="num">' + v.dueDate + '</td>' +
        '<td><span class="tag ' + lb.cls + '">' + lb.txt + '</span></td>' +
        '<td><span class="ops">' + ops + '</span></td></tr>';
    }).join('');

    var html =
      '<div class="view">' +
      '<div class="toolbar"><div class="toolbar-left"><div class="search">' + ic('search', 14) +
      '<input id="pool-q" placeholder="搜索票号 / 供应商 / 品名" value="' + (st.q || '') + '"></div>' +
      '<div class="chipset">' + statusChips + '</div></div>' +
      '<div class="demo-switch"><span class="lbl">演示状态机</span><div class="mini-chipset">' + demoBtns + '</div></div></div>' +
      demoBanner +
      '<div class="card" style="margin-bottom:16px"><div class="card-b"><div class="flowline">' + flowNodes + '</div>' +
      '<p class="h-note" style="margin-top:10px">回流主链路：供应商开票 → 上传交付 → 验真查重 → 占用匹配 → 提交审批 → ERP 入账。验真与查重由系统前置自动完成，异常票不会流入提单环节。</p></div></div>' +
      '<div class="toolbar"><div class="toolbar-left"><div class="chipset">' + dupChips + '</div></div>' +
      '<span class="h-note num">共 ' + rows.length + ' 张 · 票面合计 ' + money(rows.reduce(function (s, v) { return s + v.amount; }, 0)) + '</span></div>' +
      '<div class="card card-b flush"><div class="table-wrap"><table class="tbl">' +
      '<thead><tr><th>票号 / 供应商</th><th>品名</th><th class="r">金额</th><th>开票日</th><th>交票期限</th><th>状态</th><th></th></tr></thead>' +
      '<tbody>' + (trs || '<tr><td colspan="7"><div class="state-box"><span class="state-ic">' + ic('inbox', 22) + '</span><h4>没有符合条件的发票</h4><p>调整筛选条件或清除搜索关键词</p></div></td></tr>') +
      '</tbody></table></div></div></div>';

    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    /* 绑定：筛选 / 搜索 / 演示态 / 行点击 */
    root.querySelectorAll('[data-pf]').forEach(function (el) {
      el.addEventListener('click', function () { st.status = el.dataset.pf; A().renderView(); });
    });
    root.querySelectorAll('[data-df]').forEach(function (el) {
      el.addEventListener('click', function () { st.dup = el.dataset.df; st.status = el.dataset.df === 'dup' ? 'all' : (st.status === 'dup' ? 'all' : st.status); A().renderView(); });
    });
    root.querySelectorAll('[data-demo]').forEach(function (el) {
      el.addEventListener('click', function () { st.demo = st.demo === el.dataset.demo ? null : el.dataset.demo; A().renderView(); });
    });
    var input = root.querySelector('#pool-q');
    if (input) {
      var timer = null;
      input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          st.q = input.value; A().renderView();
          var again = root.querySelector('#pool-q');
          if (again) { again.focus(); var L = again.value.length; try { again.setSelectionRange(L, L); } catch (e) {} }
        }, 240);
      });
    }
    root.querySelectorAll('tr[data-inv]').forEach(function (tr) {
      tr.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        openInvoiceDetail(tr.dataset.inv);
      });
    });
    root.querySelectorAll('[data-inv].btn, button[data-inv]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); openInvoiceDetail(b.dataset.inv); });
    });
    root.querySelectorAll('[data-handle]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); openAbnormalHandle(b.dataset.handle); });
    });
    return html;
  };

  /* 发票详情弹窗（原件模拟 + 数电 XML 字段） */
  function openInvoiceDetail(id) {
    var v = DB.invoices.filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    var app = A();
    var lb = DB.invoiceMeta.statusLabel[v.status];
    var abnormalBanner = v.abnormal ? '<div class="banner banner-danger" style="margin-bottom:14px">' + ic('shield-alert', 16) + '<span>' + v.abnormal + '</span></div>' : '';
    var dupBanner = v.dup ? '<div class="banner banner-warn" style="margin-bottom:14px">' + ic('alert-triangle', 16) + '<span>' + (v.dupNote || '疑似重复') + '</span></div>' : '';
    var partialLine = v.partial ? '<div class="inv-line"><span>分次核销</span><b>已核 ' + money(v.partial.used) + ' / 剩余 ' + money(v.partial.remain) + '</b></div>' : '';
    var occupyLine = v.occupyBy ? '<div class="inv-line"><span>占用来源</span><b>' + v.occupyBy + '</b></div>' : '';
    var html =
      abnormalBanner + dupBanner +
      '<div class="inv-sheet"><div class="inv-sheet-h"><b>数电票</b><span>电子凭证 · 验真戳 2026-12-19</span></div>' +
      '<div class="inv-sheet-b">' +
      '<div class="inv-line"><span>发票号码</span><b>' + v.no + '</b></div>' +
      '<div class="inv-line"><span>购买方</span><b>' + DB.COMPANY.name + '</b></div>' +
      '<div class="inv-line"><span>销售方</span><b>' + v.supplier + '</b></div>' +
      '<div class="inv-line"><span>项目名称</span><b>' + v.item + '</b></div>' +
      '<div class="inv-amt-row"><div class="inv-amt-cell"><span>金额</span><b>' + money(v.amount / 1.06).replace('¥', '') + '</b></div>' +
      '<div class="inv-amt-cell"><span>税率</span><b>6%</b></div>' +
      '<div class="inv-amt-cell"><span>税额</span><b>' + money(v.amount - v.amount / 1.06).replace('¥', '') + '</b></div>' +
      '<div class="inv-amt-cell"><span>价税合计</span><b>' + money(v.amount).replace('¥', '') + '</b></div></div>' +
      partialLine + occupyLine +
      '</div></div>' +
      '<div class="xml-kv"><div><span>开票日期</span><b>' + v.invoicedAt + '</b></div><div><span>交票期限</span><b>' + v.dueDate + '</b></div>' +
      '<div><span>结算方式</span><b>' + v.payTerm + '</b></div><div><span>当前状态</span><b>' + lb.txt + '</b></div>' +
      (v.voucher ? '<div><span>凭证号</span><b>' + v.voucher + '</b></div>' : '') + '</div>';
    var foot =
      '<button class="btn btn-outline" id="inv-dl">' + ic('download', 14) + '下载原件</button>' +
      (v.status === 'abnormal' ? '<button class="btn btn-outline" data-mact="handle">' + ic('edit-3', 14) + '处理异常</button>' : '') +
      '<button class="btn btn-primary" data-mact="close">关闭</button>';
    app.openModal({ title: '发票详情 · ' + v.no, ic: 'receipt-text', body: html, foot: foot });

    var dl = document.getElementById('inv-dl');
    if (dl) dl.addEventListener('click', function () { app.toast('已下载发票原件（演示环境为样例 PDF）', 'ok'); });
    var m = document.querySelector('[data-mact="handle"]');
    if (m) m.addEventListener('click', function () { app.closeModal(); openAbnormalHandle(v.id); });
  }

  /* 异常处理弹窗 */
  function openAbnormalHandle(id) {
    var v = DB.invoices.filter(function (x) { return x.id === id; })[0];
    if (!v) return;
    var app = A();
    var html =
      '<div class="kv" style="margin-bottom:14px"><dt>发票</dt><dd class="num">' + v.no + ' · ' + money(v.amount) + '</dd>' +
      '<dt>异常原因</dt><dd>' + (v.abnormal || '疑似重复，需人工比对') + '</dd></div>' +
      '<div class="form-item full"><label>处理方式 <em>*</em></label>' +
      '<div class="pick-list">' +
      '<button class="pick" data-way="reverify"><span class="pick-radio"></span><span class="pick-main"><span class="l1">人工核验后重试</span><span class="l2">财务调取合同与底账比对，确认无误后重试验真</span></span></button>' +
      '<button class="pick" data-way="return"><span class="pick-radio"></span><span class="pick-main"><span class="l1">退回供应商重开</span><span class="l2">生成退回通知并通过企业微信同步供应商</span></span></button>' +
      '<button class="pick" data-way="hold"><span class="pick-radio"></span><span class="pick-main"><span class="l1">标记异常挂起</span><span class="l2">锁定该票并记录台账，不影响账期付款流程</span></span></button>' +
      '</div></div>' +
      '<div class="form-item full" style="margin-top:12px"><label>备注</label><textarea class="input" id="ah-note" placeholder="核验依据、沟通记录等（会写入留痕）"></textarea></div>';
    app.openModal({ title: '异常处理 · ' + v.no, ic: 'shield-alert', body: html, foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-primary" data-mact="save" disabled>保存</button>' });

    var way = null;
    var saveBtn = document.querySelector('[data-mact="save"]');
    root_modal_bind();
    function root_modal_bind() {
      document.querySelectorAll('[data-way]').forEach(function (el) {
        el.addEventListener('click', function () {
          way = el.dataset.way;
          document.querySelectorAll('[data-way]').forEach(function (x) { x.classList.remove('on'); });
          el.classList.add('on');
          if (saveBtn) saveBtn.disabled = false;
        });
      });
      var cancel = document.querySelector('[data-mact="cancel"]');
      if (cancel) cancel.addEventListener('click', function () { app.closeModal(); });
      if (saveBtn) saveBtn.addEventListener('click', function () {
        if (!way) return;
        v.abnormalHandled = way;
        app.closeModal();
        app.toast(way === 'reverify' ? '已转人工核验，验真队列已更新' : way === 'return' ? '已生成退回通知，企业微信已同步供应商' : '已标记异常挂起，台账留痕完成', 'ok');
        setTimeout(function () { A().renderView(); }, 500);
      });
    }
  }

  /* ================= P3 预付催收台账 ================= */
  Views.ledger = function (root) {
    var st = S().ledger;
    var chips = [['all', '全部'], ['notdue', '未到期'], ['duesoon', '7 天内到期'], ['overdue', '已逾期']].map(function (c) {
      return '<button class="chip' + (st.aging === c[0] ? ' on' : '') + '" data-lf="' + c[0] + '">' + c[1] + '</button>';
    }).join('');

    function rowBucket(r) {
      if (r.status === 'overdue') return 'overdue';
      if (r.status === 'duesoon') return 'duesoon';
      return 'notdue';
    }
    var rows = DB.ledger.filter(function (r) { return st.aging === 'all' || rowBucket(r) === st.aging; });

    var stLabel = { notdue: ['tag-gray', '未到期'], ok: ['tag-primary', '回票正常'], duesoon: ['tag-warn', '临期'], overdue: ['tag-danger', '已逾期'] };

    var trs = rows.map(function (r) {
      var lb = stLabel[r.status];
      var lastDun = r.dunLog.length ? r.dunLog[r.dunLog.length - 1] : null;
      var promise = r.promise ? '<span class="tag tag-primary" style="margin-left:6px">承诺 ' + r.promise.date + '</span>' : '';
      var esc = r.escalated ? '<span class="tag tag-danger" style="margin-left:6px">已升级</span>' : '';
      return '<tr><td><b style="color:var(--ink)">' + r.supplier + '</b><span class="sub">' + r.terms + ' · ' + r.invCount + ' 张票' + promise + esc + '</span></td>' +
        '<td class="num">' + r.period + '</td><td class="num">' + r.payDate + '</td>' +
        '<td class="num">' + r.dueDate + '</td><td class="amt">' + money(r.amount) + '</td>' +
        '<td>' + (r.status === 'overdue' ? '<span class="num" style="color:var(--danger);font-weight:600">逾期 ' + r.overdueDays + ' 天</span>' : '<span class="tag ' + lb[0] + '">' + lb[1] + '</span>') + '</td>' +
        '<td class="ellipsis">' + (lastDun ? lastDun.at + ' · ' + lastDun.way : '—') + '</td>' +
        '<td><span class="ops">' +
        '<button class="btn btn-outline btn-sm" data-dun="' + r.id + '">' + ic('phone', 13) + '催收</button>' +
        (r.status === 'overdue' && !r.escalated ? '<button class="btn btn-danger btn-sm" data-up="' + r.id + '">升级</button>' : '') +
        '<button class="btn btn-ghost btn-sm" data-detail="' + r.id + '">明细</button>' +
        '</span></td></tr>';
    }).join('');

    var overdueSum = DB.ledger.filter(function (r) { return r.status === 'overdue'; }).reduce(function (s, r) { return s + r.amount; }, 0);

    var html =
      '<div class="view">' +
      '<div class="banner banner-warn">' + ic('alert-triangle', 16) + '<span><b>催收口径</b>：交票期限 = 付款日 + 15 天；逾期 10 天自动升级至采购负责人。当前已逾期 <b class="num">' + money(overdueSum) + '</b>，最久一笔逾期 26 天。</span></div>' +
      '<div class="toolbar"><div class="chipset">' + chips + '</div>' +
      '<span class="h-note num">共 ' + rows.length + ' 个账期 · 应收票面 ' + money(rows.reduce(function (s, r) { return s + r.amount; }, 0)) + '</span></div>' +
      '<div class="card card-b flush"><div class="table-wrap"><table class="tbl">' +
      '<thead><tr><th>供应商 / 条款</th><th>账期</th><th>付款日</th><th>交票期限</th><th class="r">票面金额</th><th>状态</th><th>最近催收</th><th></th></tr></thead>' +
      '<tbody>' + (trs || '<tr><td colspan="8"><div class="state-box"><span class="state-ic">' + ic('circle-check', 22) + '</span><h4>该账龄段暂无台账</h4></div></td></tr>') +
      '</tbody></table></div></div>' +
      '<p class="h-note" style="margin-top:12px">催收留痕：电话 / 企业微信 / 升级动作全部写入台账时间线，供应商承诺回票日期可登记并在逾期时自动比对。</p></div>';

    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    root.querySelectorAll('[data-lf]').forEach(function (el) {
      el.addEventListener('click', function () { st.aging = el.dataset.lf; A().renderView(); });
    });
    root.querySelectorAll('[data-dun]').forEach(function (b) { b.addEventListener('click', function () { openDun(b.dataset.dun); }); });
    root.querySelectorAll('[data-up]').forEach(function (b) { b.addEventListener('click', function () { openUpgrade(b.dataset.up); }); });
    root.querySelectorAll('[data-detail]').forEach(function (b) { b.addEventListener('click', function () { openRowDetail(b.dataset.detail); }); });
    return html;
  };

  /* 催收弹窗：承诺回票日期留痕 */
  function openDun(id) {
    var r = DB.ledger.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    var app = A();
    var html =
      '<div class="kv" style="margin-bottom:14px"><dt>供应商</dt><dd>' + r.supplier + '</dd>' +
      '<dt>账期</dt><dd class="num">' + r.period + ' · ' + money(r.amount) + '</dd>' +
      '<dt>状态</dt><dd>' + (r.status === 'overdue' ? '已逾期 ' + r.overdueDays + ' 天' : r.status === 'duesoon' ? '临期（' + r.dueDate + ' 到期）' : '未到期') + '</dd></div>' +
      '<div class="form-grid"><div class="form-item"><label>承诺回票日期 <em>*</em></label><input type="date" class="input" id="dun-date" value="' + (r.promise ? r.promise.date : DB.TODAY) + '"></div>' +
      '<div class="form-item"><label>催收方式</label><select class="input" id="dun-way"><option>电话</option><option>企业微信</option><option>邮件</option><option>上门沟通</option></select></div>' +
      '<div class="form-item full"><label>沟通纪要</label><textarea class="input" id="dun-note" placeholder="对方回复、承诺内容等（自动写入催收时间线）">' + (r.promise ? r.promise.note : '') + '</textarea></div></div>' +
      '<p class="field-hint" style="margin-top:10px">' + ic('history', 12) + ' 留痕说明：保存后写入台账时间线，操作人与时间自动记录，不可删除。</p>';
    app.openModal({ title: '登记催收 · ' + r.supplier, ic: 'phone', body: html, foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-primary" data-mact="save">' + ic('check', 14) + '保存留痕</button>' });

    document.querySelector('[data-mact="cancel"]').addEventListener('click', function () { app.closeModal(); });
    document.querySelector('[data-mact="save"]').addEventListener('click', function () {
      var d = document.getElementById('dun-date').value;
      var way = document.getElementById('dun-way').value;
      var note = document.getElementById('dun-note').value || '电话催收，对方已知悉';
      r.promise = { date: d, note: note, by: '李婧', at: DB.TODAY };
      r.dunLog.push({ at: DB.TODAY, way: way, note: note + '（承诺 ' + d + ' 回票）' });
      app.closeModal();
      app.toast('催收已留痕，承诺回票 ' + d + '，到期未回自动升级', 'ok');
      A().renderView();
    });
  }

  /* 升级弹窗 */
  function openUpgrade(id) {
    var r = DB.ledger.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    var app = A();
    var html =
      '<div class="banner banner-danger">' + ic('flag', 16) + '<span><b>' + r.supplier + '</b> 已逾期 <b class="num">' + r.overdueDays + ' 天</b>（' + money(r.amount) + '），按规则可升级处理。</span></div>' +
      '<div class="form-item"><label>升级对象 <em>*</em></label><div class="pick-list">' +
      '<button class="pick" data-to="采购负责人"><span class="pick-radio"></span><span class="pick-main"><span class="l1">采购负责人</span><span class="l2">暂停后续订单付款，由采购介入催票</span></span></button>' +
      '<button class="pick" data-to="财务负责人"><span class="pick-radio"></span><span class="pick-main"><span class="l1">财务负责人</span><span class="l2">纳入月度供应商评审，必要时法务函件</span></span></button>' +
      '</div></div>' +
      '<div class="form-item" style="margin-top:12px"><label>说明</label><textarea class="input" id="up-note">逾期 ' + r.overdueDays + ' 天未回票，累计催收 ' + r.dunLog.length + ' 次无果</textarea></div>';
    app.openModal({ title: '逾期升级 · ' + r.period, ic: 'flag', body: html, foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-danger" data-mact="save" disabled>' + ic('arrow-right', 14) + '确认升级</button>' });

    var to = null, save = document.querySelector('[data-mact="save"]');
    document.querySelectorAll('[data-to]').forEach(function (el) {
      el.addEventListener('click', function () {
        to = el.dataset.to;
        document.querySelectorAll('[data-to]').forEach(function (x) { x.classList.remove('on'); });
        el.classList.add('on'); save.disabled = false;
      });
    });
    document.querySelector('[data-mact="cancel"]').addEventListener('click', function () { app.closeModal(); });
    save.addEventListener('click', function () {
      r.escalated = true;
      r.dunLog.push({ at: DB.TODAY, way: '升级', note: '逾期 ' + r.overdueDays + ' 天，升级至' + to + '：' + (document.getElementById('up-note').value || '') });
      app.closeModal();
      app.toast('已升级至' + to + '，升级动作写入台账留痕', 'warn');
      A().renderView();
    });
  }

  /* 台账行明细 */
  function openRowDetail(id) {
    var r = DB.ledger.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    var app = A();
    var tl = r.dunLog.map(function (d, i) {
      var cls = d.way === '升级' ? 'bad' : (i === r.dunLog.length - 1 ? 'cur' : 'done');
      return '<li><span class="tl-dot ' + cls + '"></span><div class="tl-t">' + d.way + '<span class="tag tag-gray">' + d.at + '</span></div><div class="tl-d">' + d.note + '</div></li>';
    }).join('') || '<li><span class="tl-dot"></span><div class="tl-t">暂无催收记录</div></li>';
    var html =
      '<dl class="kv" style="margin-bottom:16px"><dt>供应商</dt><dd>' + r.supplier + '</dd>' +
      '<dt>结算条款</dt><dd>' + r.terms + '</dd><dt>账期 / 付款日</dt><dd class="num">' + r.period + ' · ' + r.payDate + '</dd>' +
      '<dt>交票期限</dt><dd class="num">' + r.dueDate + '（付款日 +15 天）</dd>' +
      '<dt>票面金额</dt><dd class="num">' + money(r.amount) + ' · ' + r.invCount + ' 张</dd>' +
      '<dt>承诺回票</dt><dd>' + (r.promise ? r.promise.date + ' · ' + r.promise.note : '—') + '</dd></dl>' +
      '<h5 style="font-size:12.5px;color:var(--text-sub);margin-bottom:12px">催收时间线</h5><ul class="timeline">' + tl + '</ul>';
    app.openModal({ title: '台账明细 · ' + r.supplier, ic: 'history', wide: true, body: html, foot: '<button class="btn btn-outline" data-mact="dun">' + ic('phone', 14) + '登记催收</button><button class="btn btn-primary" data-mact="close">关闭</button>' });
    document.querySelector('[data-mact="dun"]').addEventListener('click', function () { app.closeModal(); openDun(r.id); });
    document.querySelector('[data-mact="close"]').addEventListener('click', function () { app.closeModal(); });
  }

  /* ================= P4 员工提单配票 ================= */
  function checksFor(inv) {
    if (!inv) return null;
    if (inv.status === 'occupied') return { level: 'block', msg: '该发票已被「' + inv.occupyBy + '」占用，一张发票同一时间只能挂在一张有效单据上', extra: '请联系采购确认释放，或改用其他发票' };
    if (inv.status === 'abnormal') return { level: 'block', msg: '验真异常：' + inv.abnormal, extra: '请先在发票池完成异常处理（人工核验 / 退回重开）' };
    if (inv.supplierIssue) return { level: 'block', msg: '供应商不一致：' + inv.supplierIssue, extra: '提单校验要求票面抬头与供应商主数据一致' };
    if (inv.dup) return { level: 'warn', msg: inv.dupNote || '疑似重复', extra: '确认非重复可继续提交，重复提单会被拦截并留痕' };
    if (inv.partial) return { level: 'warn', msg: '分次核销：该票总额 ' + money(inv.partial.total) + '，已核 ' + money(inv.partial.used), extra: '本次按剩余 ' + money(inv.partial.remain) + ' 核销，累计核满后自动锁定' };
    return { level: 'ok', msg: '验真通过 · 查重无冲突 · 未被占用', extra: '可正常提交' };
  }

  Views.submit = function (root) {
    var st = S().p4;
    /* 小助手草稿预填：跳转进来时自动选中 i1 */
    if (S().p4Draft) { st.invId = 'i1'; delete S().p4Draft; }

    var tabs = [['ticket', '按发票提单'], ['biz', '按业务单据'], ['draft', '草稿']].map(function (t) {
      return '<button class="' + (st.tab === t[0] ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');

    var prog = DB.myProgress;
    var progChips = '<span class="chip chip-gray num">本月已提交 ' + prog.submitted + '</span>' +
      '<span class="chip chip-gray num">通过 ' + prog.approved + '</span>' +
      '<span class="chip chip-gray num">进行中 ' + prog.pending + '</span>';

    var bodyHtml = '';
    if (st.tab === 'ticket') bodyHtml = ticketTab(st);
    else if (st.tab === 'biz') bodyHtml = bizTab();
    else bodyHtml = draftTab();

    var receipt = st.receipt;
    if (st.tab === 'ticket' && receipt) {
      bodyHtml =
        '<div class="state-box" style="padding:40px 20px"><span class="state-ic" style="background:var(--primary-soft);color:var(--primary)">' + ic('circle-check', 24) + '</span>' +
        '<h4>提交成功 · ' + receipt.ticket + '</h4><p>审批链：' + receipt.node + '<br>' + receipt.eta + '</p>' +
        '<div class="voucher" style="width:320px;text-align:left;margin-top:6px"><div class="v-head">提单回执</div>' +
        '<div class="v-line"><span>单号</span><span class="num">' + receipt.ticket + '</span></div>' +
        '<div class="v-line"><span>发票</span><span class="num">' + receipt.invNo + '</span></div>' +
        '<div class="v-line v-total"><span>金额</span><span class="num">' + money(receipt.amount) + '</span></div></div>' +
        '<button class="btn btn-primary" data-act="again" style="margin-top:14px">' + ic('plus', 14) + '再提一单</button></div>';
    }

    var html =
      '<div class="view">' +
      '<div class="toolbar"><div class="subtabs">' + tabs + '</div><div class="toolbar-left">' + progChips + '</div></div>' +
      '<div class="banner banner-ai">' + ic('sparkles', 16) + '<span><b>提单规则</b>：报销类一票一报；预付 / 月结支持一票分次核销（累计核满自动锁定）；占用与验真异常的发票会被拦截。</span></div>' +
      '<div class="card"><div class="card-b">' + bodyHtml + '</div></div></div>';

    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    root.querySelectorAll('[data-tab]').forEach(function (el) {
      el.addEventListener('click', function () { st.tab = el.dataset.tab; A().renderView(); });
    });
    var again = root.querySelector('[data-act="again"]');
    if (again) again.addEventListener('click', function () { delete st.receipt; st.invId = null; A().renderView(); });

    if (st.tab === 'ticket') bindTicket(root, st);
    return html;
  };

  function ticketTab(st) {
    var picks = DB.invoices.filter(function (v) { return v.status !== 'booked'; }).map(function (v) {
      var blocked = v.status === 'occupied' || v.status === 'abnormal' || !!v.supplierIssue;
      var chk = checksFor(v);
      var tags = '<span class="tag ' + DB.invoiceMeta.statusLabel[v.status].cls + '">' + DB.invoiceMeta.statusLabel[v.status].txt + '</span>' +
        (v.dup ? '<span class="tag tag-warn">疑似重复</span>' : '') +
        (v.partial ? '<span class="tag tag-partner">分次核销</span>' : '');
      return '<button class="pick' + (st.invId === v.id ? ' on' : '') + (blocked ? ' blocked' : '') + '" data-pick="' + v.id + '"' + (blocked ? ' disabled' : '') + '>' +
        '<span class="pick-radio"></span><span class="pick-main"><span class="l1">' + v.no + ' · ' + v.supplier + tags + '</span>' +
        '<span class="l2">' + v.item + ' · 期限 ' + v.dueDate + (chk && chk.level !== 'ok' ? ' · ' + chk.msg.split('：')[0].split('，')[0] : '') + '</span></span>' +
        '<span class="pick-amt num">' + money(v.partial ? v.partial.remain : v.amount) + '</span></button>';
    }).join('');

    var inv = DB.invoices.filter(function (v) { return v.id === st.invId; })[0];
    var chk = checksFor(inv);
    var chkHtml = '';
    if (chk) {
      chkHtml = '<div class="vline ' + (chk.level === 'ok' ? 'ok' : chk.level === 'warn' ? 'warn' : 'bad') + '">' +
        ic(chk.level === 'ok' ? 'circle-check' : chk.level === 'warn' ? 'alert-triangle' : 'circle-alert', 14) + chk.msg + '</div>' +
        '<div class="field-hint" style="margin:2px 0 0 22px">' + chk.extra + '</div>';
    }
    var formHtml = inv ?
      '<div class="form-grid" style="margin-top:16px">' +
      '<div class="form-item"><label>费用类型 <em>*</em></label><select class="input" id="p4-type"><option' + (inv.payTerm === '预付' ? ' selected' : '') + '>预付核销</option><option' + (inv.payTerm === '月结' ? ' selected' : '') + '>采购付款</option><option>费用报销（一票一报）</option></select></div>' +
      '<div class="form-item"><label>关联业务单据 <em>*</em></label><select class="input" id="p4-doc">' +
      DB.bizDocs.map(function (d) { return '<option>' + d.id + ' · ' + d.type + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-item"><label>本次核销金额</label><input class="input num" value="' + money(inv.partial ? inv.partial.remain : inv.amount) + '" readonly></div>' +
      '<div class="form-item"><label>交票期限</label><input class="input num" value="' + inv.dueDate + '" readonly></div>' +
      '<div class="form-item full"><label>备注</label><textarea class="input" id="p4-note" placeholder="业务背景、合同号等（选填）"></textarea></div></div>' +
      '<div style="margin-top:16px;display:flex;gap:8px;justify-content:flex-end">' +
      '<button class="btn btn-primary" data-act="submit"' + (chk && chk.level === 'block' ? ' disabled' : '') + '>' + ic('send', 14) + '提交审批</button></div>'
      : '<div class="state-box" style="padding:36px 20px"><span class="state-ic">' + ic('file-up', 22) + '</span><h4>从上方选择一张发票开始</h4><p>系统已自动完成验真查重与占用校验，异常票不可选择</p></div>';

    return '<div class="pick-list">' + picks + '</div>' +
      (chk ? '<div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--hairline-strong)">' + chkHtml + '</div>' : '') +
      formHtml;
  }

  function bindTicket(root, st) {
    root.querySelectorAll('[data-pick]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (el.classList.contains('blocked')) { A().toast('该发票被占用 / 验真异常 / 供应商不一致，不可提单', 'warn'); return; }
        st.invId = el.dataset.pick;
        delete st.receipt;
        A().renderView();
      });
    });
    var btn = root.querySelector('[data-act="submit"]');
    if (btn) btn.addEventListener('click', function () {
      var inv = DB.invoices.filter(function (v) { return v.id === st.invId; })[0];
      if (!inv) return;
      btn.disabled = true; btn.innerHTML = '提交中…';
      API.submitTicket({ invNo: inv.no, amount: inv.partial ? inv.partial.remain : inv.amount }).then(function (res) {
        st.receipt = res;
        A().renderView();
        A().toast('提单已提交：' + res.ticket, 'ok');
      });
    });
  }

  function bizTab() {
    var rows = DB.bizDocs.map(function (d) {
      var inv = DB.invoices.filter(function (v) { return v.id === d.inv; })[0];
      var tag = inv ? ['tag-primary', '已配票 · ' + inv.no] : (d.status === '待配票' ? ['tag-warn', '待配票'] : ['tag-gray', d.status]);
      return '<tr><td class="mono">' + d.id + '</td><td>' + d.type + '</td><td>' + d.supplier + '</td>' +
        '<td class="amt">' + money(d.amount) + '</td><td>' + d.status + '</td>' +
        '<td><span class="tag ' + tag[0] + '">' + tag[1] + '</span></td></tr>';
    }).join('');
    return '<div class="table-wrap"><table class="tbl">' +
      '<thead><tr><th>单据号</th><th>类型</th><th>供应商</th><th class="r">金额</th><th>状态</th><th>配票</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +
      '<p class="field-hint" style="margin-top:12px">业务单据先行（采购订单 / 预付单 / 报销单），发票到达后自动匹配挂接；提单时按单据校验供应商一致性与金额容差。</p>';
  }

  function draftTab() {
    var note = S().lastDraftNote;
    if (S().p4Draft || note) {
      return '<div class="banner banner-ai">' + ic('sparkles', 16) + '<span><b>小助手草稿</b>：' + note + '</span></div>' +
        '<div class="state-box" style="padding:30px 20px"><span class="state-ic">' + ic('file-text', 22) + '</span><h4>草稿已预填到「按发票提单」</h4><p>切换到第一个页签即可确认并提交</p>' +
        '<button class="btn btn-primary btn-sm" data-act="goto-ticket">' + ic('arrow-right', 13) + '去确认</button></div>';
    }
    return '<div class="state-box" style="padding:44px 20px"><span class="state-ic">' + ic('file-text', 22) + '</span><h4>暂无草稿</h4><p>在「发票小助手」里说「帮我起草提单」，会按验真通过的发票自动预填到这里</p></div>';
  }

  /* draftTab 的跳转按钮（事件绑定放在 submit 主函数里补一次） */
  var _origSubmit = Views.submit;
  Views.submit = function (root) {
    var html = _origSubmit(root);
    if (mounted(root)) {
      var g = root.querySelector('[data-act="goto-ticket"]');
      if (g) g.addEventListener('click', function () { S().p4.tab = 'ticket'; A().renderView(); });
    }
    return html;
  };
})();
