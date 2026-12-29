/* views-b.js —— 视图 P5-P8：财务审核台 / 月结匹配台 / 预警与配置 / 发票小助手
   闭包捕获跨脚本全局；A() 动态取 App（DOM expando 兜底） */
window.Views = window.Views || {};
(function () {
  var Views = window.Views;
  var DB = window.DB;
  var API = window.API;
  var A = function () { return window.App || document.documentElement.__app; };
  var S = function () { return A().state; };
  var ic = function (n, s) { return window.iconSVG(n, s || 14); };
  var money = function (n) { return '¥' + Number(n).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  function mounted(root) { return root && typeof root.querySelectorAll === 'function'; }
  function invOf(r) { return r.id === 'r4' ? DB.reviewInvFake : DB.invoices.filter(function (v) { return v.id === r.invId; })[0]; }

  /* ================= P5 财务审核台 ================= */
  Views.review = function (root) {
    var st = S().review;
    if (!st.sel) st.sel = 'r1';
    var tabs = [['pending', '待审批', DB.reviews.filter(function (r) { return r.status === 'pending'; }).length], ['done', '已审批', DB.reviews.filter(function (r) { return r.status !== 'pending'; }).length]].map(function (t) {
      return '<button class="' + (st.tab === t[0] ? 'on' : '') + '" data-rt="' + t[0] + '">' + t[1] + '<span class="cnt">' + t[2] + '</span></button>';
    }).join('');

    var list = DB.reviews.filter(function (r) { return st.tab === 'pending' ? r.status === 'pending' : r.status !== 'pending'; });
    var items = list.map(function (r) {
      return '<button class="rv-item' + (st.sel === r.id ? ' on' : '') + '" data-rsel="' + r.id + '">' +
        '<span class="rv-main"><span class="l1">' + r.ticket + '<span class="tag ' + (r.type === '预付核销' ? 'tag-partner' : r.type === '费用报销' ? 'tag-info' : 'tag-primary') + '">' + r.type + '</span></span>' +
        '<span class="l2">' + r.submitter + ' · ' + r.submitAt + '</span></span>' +
        '<span class="rv-amt num">' + money(r.amount) + '</span></button>';
    }).join('') || '<div class="state-box" style="padding:30px"><span class="state-ic">' + ic('circle-check', 22) + '</span><h4>已清空</h4></div>';

    var r = DB.reviews.filter(function (x) { return x.id === st.sel; })[0] || list[0];
    var detail;
    if (!r) {
      detail = '<div class="state-box" style="padding:60px 20px"><span class="state-ic">' + ic('clipboard-check', 24) + '</span><h4>暂无待审批单据</h4><p>员工提单后会实时进入审核台</p></div>';
    } else {
      var inv = invOf(r);
      var statusTag = r.status === 'pending' ? '<span class="tag tag-warn">待审批</span>' : r.status === 'approved' ? '<span class="tag tag-primary">已通过 · ' + (r.voucher || '') + '</span>' : '<span class="tag tag-danger">已驳回</span>';
      detail =
        '<div class="card-h" style="border-bottom:1px solid var(--hairline)"><h3>' + ic('clipboard-check', 15) + r.ticket + statusTag + '</h3>' +
        '<span class="h-note">' + r.node + '</span></div>' +
        '<div class="card-b">' +
        '<dl class="kv" style="margin-bottom:14px"><dt>类型</dt><dd>' + r.type + '</dd>' +
        '<dt>提交人</dt><dd>' + r.submitter + ' · ' + r.submitAt + '</dd>' +
        '<dt>发票</dt><dd class="num">' + (inv ? inv.no + ' · ' + inv.supplier : '—') + '</dd>' +
        '<dt>票面金额</dt><dd class="num">' + (inv ? money(inv.amount) : '—') + (inv && inv.partial ? '（剩余可核 ' + money(inv.partial.remain) + '）' : '') + '</dd>' +
        '<dt>本次金额</dt><dd class="num">' + money(r.amount) + '</dd>' +
        '<dt>说明</dt><dd>' + r.note + '</dd></dl>' +
        '<div class="vline ok">' + ic('shield-check', 14) + '验真通过（税务底账一致）</div>' +
        '<div class="vline ok">' + ic('copy', 14) + '查重无冲突（近 7 天无同票）</div>' +
        '<div class="vline ' + (r.status === 'pending' ? 'warn' : 'ok') + '">' + ic('scale', 14) + '金额容差校验：差异 0 元（≤ 3,000 元阈值）</div>' +
        '<div style="margin-top:16px"><h5 style="font-size:12.5px;color:var(--text-sub);margin-bottom:10px">' + DB.erpWritebackDemo.title + '</h5>' +
        '<div class="steps">' + DB.erpWritebackDemo.steps.map(function (s, i) {
          return '<div class="step' + (s.done ? ' done' : ' cur') + '"><span class="step-dot">' + (i + 1) + '</span><span>' + s.txt + '<br><span style="color:var(--text-sub);font-size:10.5px">' + s.t + '</span></span></div>';
        }).join('') + '</div></div>' +
        (r.status === 'pending' ?
          '<div style="margin-top:20px;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">' +
          '<button class="btn btn-ghost btn-sm" data-ract="hold">' + ic('undo-2', 14) + '转验真</button>' +
          '<button class="btn btn-outline btn-sm" data-ract="relink">' + ic('link-2', 14) + '改挂单据</button>' +
          '<button class="btn btn-danger" data-ract="reject">' + ic('x', 14) + '驳回</button>' +
          '<button class="btn btn-primary" data-ract="approve">' + ic('check-check', 14) + '通过并回写 ERP</button></div>'
          : '<div class="voucher" style="margin-top:16px"><div class="v-head">ERP 回写回执</div><div class="v-line"><span>凭证号</span><span class="num">' + (r.voucher || '—') + '</span></div><div class="v-line"><span>回写状态</span><span>成功（金蝶云星空 · 应付模块）</span></div></div>') +
        '</div>';
    }

    var html =
      '<div class="view">' +
      '<div class="toolbar"><div class="subtabs">' + tabs + '</div>' +
      '<span class="h-note">审批通过后系统自动生成凭证并回写 ERP，回执凭证号回流至台账</span></div>' +
      '<div class="review-grid">' +
      '<div class="card card-b flush"><div class="review-list">' + items + '</div></div>' +
      '<div class="card" style="overflow:hidden">' + detail + '</div>' +
      '</div></div>';

    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    root.querySelectorAll('[data-rt]').forEach(function (el) {
      el.addEventListener('click', function () { st.tab = el.dataset.rt; A().renderView(); });
    });
    root.querySelectorAll('[data-rsel]').forEach(function (el) {
      el.addEventListener('click', function () { st.sel = el.dataset.rsel; A().renderView(); });
    });
    root.querySelectorAll('[data-ract]').forEach(function (el) {
      var act = el.dataset.ract;
      if (act === 'approve') el.addEventListener('click', function () { approveReview(el, r); });
      if (act === 'reject') el.addEventListener('click', function () { rejectReview(r); });
      if (act === 'relink') el.addEventListener('click', function () { relinkReview(r); });
      if (act === 'hold') el.addEventListener('click', function () {
        A().toast('已退回验真环节，发票重新进入验真队列并留痕', 'warn');
        r.status = 'verify';
        setTimeout(function () { A().renderView(); }, 600);
      });
    });
    return html;
  };

  /* 审批通过 → ERP 回写 → 凭证号回执 */
  function approveReview(btn, r) {
    var app = A();
    btn.disabled = true; btn.innerHTML = '回写中…';
    API.approveAndWriteback(r.id).then(function (res) {
      r.status = 'approved'; r.voucher = res.voucher;
      app.openModal({
        title: '回执 · 审批通过', ic: 'circle-check',
        body: '<div class="state-box" style="padding:20px 0 8px"><span class="state-ic" style="background:var(--primary-soft);color:var(--primary)">' + ic('check-check', 24) + '</span>' +
          '<h4>已通过并回写 ERP</h4><p>' + r.ticket + ' · ' + money(r.amount) + '</p></div>' +
          '<div class="voucher"><div class="v-head">凭证回执</div>' +
          res.lines.map(function (l) { return '<div class="v-line"><span>' + l.k + '</span><span class="num">' + l.v + '</span></div>'; }).join('') +
          '<div class="v-line v-total"><span>金额</span><span class="num">' + money(r.amount) + '</span></div></div>',
        foot: '<button class="btn btn-primary" data-mact="close">完成</button>'
      });
      document.querySelector('[data-mact="close"]').addEventListener('click', function () { app.closeModal(); A().renderView(); });
      app.toast('凭证 ' + res.voucher + ' 已生成，ERP 回写成功', 'ok');
    });
  }

  function rejectReview(r) {
    var app = A();
    app.openModal({
      title: '驳回 · ' + r.ticket, ic: 'x',
      body: '<div class="form-item full"><label>驳回原因 <em>*</em></label><div class="pick-list">' +
        '<button class="pick" data-why="发票信息与业务单据不符"><span class="pick-radio"></span><span class="pick-main"><span class="l1">发票信息与业务单据不符</span></span></button>' +
        '<button class="pick" data-why="附件不齐（缺签收单/合同）"><span class="pick-radio"></span><span class="pick-main"><span class="l1">附件不齐（缺签收单 / 合同）</span></span></button>' +
        '<button class="pick" data-why="金额超预算，需补充审批"><span class="pick-radio"></span><span class="pick-main"><span class="l1">金额超预算，需补充审批</span></span></button>' +
        '</div></div><div class="form-item full" style="margin-top:12px"><label>补充说明</label><textarea class="input" id="rj-note"></textarea></div>',
      foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-danger" data-mact="save" disabled>确认驳回</button>'
    });
    var why = null, save = document.querySelector('[data-mact="save"]');
    document.querySelectorAll('[data-why]').forEach(function (el) {
      el.addEventListener('click', function () {
        why = el.dataset.why;
        document.querySelectorAll('[data-why]').forEach(function (x) { x.classList.remove('on'); });
        el.classList.add('on'); save.disabled = false;
      });
    });
    document.querySelector('[data-mact="cancel"]').addEventListener('click', function () { app.closeModal(); });
    save.addEventListener('click', function () {
      r.status = 'rejected'; r.note = '驳回：' + why + (document.getElementById('rj-note').value ? ' · ' + document.getElementById('rj-note').value : '');
      app.closeModal(); app.toast('已驳回并通知提交人，驳回原因写入留痕', 'warn');
      A().renderView();
    });
  }

  function relinkReview(r) {
    var app = A();
    app.openModal({
      title: '改挂业务单据 · ' + r.ticket, ic: 'link-2',
      body: '<p class="field-hint" style="margin-bottom:12px">一张发票同一时间只能挂在一张有效单据上；改挂后原单据自动释放占用，双方留痕。</p>' +
        '<div class="form-item"><label>改挂到</label><select class="input" id="rl-doc">' +
        DB.bizDocs.map(function (d) { return '<option>' + d.id + ' · ' + d.type + ' · ' + money(d.amount) + '</option>'; }).join('') + '</select></div>',
      foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-primary" data-mact="save">确认改挂</button>'
    });
    document.querySelector('[data-mact="cancel"]').addEventListener('click', function () { app.closeModal(); });
    document.querySelector('[data-mact="save"]').addEventListener('click', function () {
      var doc = document.getElementById('rl-doc').value.split(' · ')[0];
      app.closeModal(); app.toast('已改挂至 ' + doc + '，占用关系已同步', 'ok');
    });
  }

  /* ================= P6 月结匹配台 ================= */
  Views.match = function (root) {
    var stLabel = { ready: ['tag-primary', '待确认核销'], diff: ['tag-danger', '金额差异'], attach: ['tag-warn', '待补挂单据'], done: ['tag-info', '已完成'] };
    var trs = DB.matchRows.map(function (m) {
      var lb = stLabel[m.status];
      var ops = '';
      if (m.status === 'ready') ops = '<button class="btn btn-primary btn-sm" data-mc="' + m.id + '">' + ic('check-check', 13) + '确认核销</button>';
      if (m.status === 'diff') ops = '<button class="btn btn-danger btn-sm" data-md="' + m.id + '">' + ic('scale', 13) + '差异处理</button>';
      if (m.status === 'attach') ops = '<button class="btn btn-outline btn-sm" data-ma="' + m.id + '">' + ic('paperclip', 13) + '补挂单据</button>';
      if (m.status === 'done') ops = '<span class="tag tag-info num">' + m.voucher + '</span>';
      return '<tr><td>' + m.type + '</td><td>' + m.supplier + '<span class="sub mono">' + m.prepaidNo + '</span></td>' +
        '<td class="mono">' + m.invNo + '</td>' +
        '<td class="amt">' + money(m.expect) + '</td><td class="amt">' + money(m.invoiced) + '</td>' +
        '<td class="amt">' + (m.diff ? '<span style="color:var(--danger)">' + money(m.diff) + '</span>' : '0.00') + '</td>' +
        '<td><span class="tag ' + lb[0] + '">' + lb[1] + '</span></td>' +
        '<td><span class="ops">' + ops + '</span></td></tr>';
    }).join('');

    var diffCnt = DB.matchRows.filter(function (m) { return m.status === 'diff' || m.status === 'attach'; }).length;
    var html =
      '<div class="view">' +
      (diffCnt ? '<div class="banner banner-warn">' + ic('scale', 16) + '<span><b>' + diffCnt + ' 笔待处理</b>：金额差异超过 3,000 元容差或资料不齐，确认后凭证才允许回写 ERP。</span></div>' : '') +
      '<div class="card card-b flush"><div class="table-wrap"><table class="tbl">' +
      '<thead><tr><th>类型</th><th>供应商 / 核销单</th><th>发票</th><th class="r">预期金额</th><th class="r">票面金额</th><th class="r">差异</th><th>状态</th><th></th></tr></thead>' +
      '<tbody>' + trs + '</tbody></table></div></div>' +
      '<p class="h-note" style="margin-top:12px">匹配口径：预付按核销单逐笔对冲；月结按账期汇总对账；一票分次核销累计至票面总额后自动锁定。</p></div>';

    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    root.querySelectorAll('[data-mc]').forEach(function (b) {
      b.addEventListener('click', function () {
        var m = DB.matchRows.filter(function (x) { return x.id === b.dataset.mc; })[0];
        b.disabled = true; b.innerHTML = '核销中…';
        API.confirmMatch(m.id).then(function (res) {
          m.status = 'done'; m.voucher = res.voucher;
          A().toast(res.msg + '：' + res.voucher, 'ok');
          A().renderView();
        });
      });
    });
    root.querySelectorAll('[data-md]').forEach(function (b) { b.addEventListener('click', function () { openDiff(b.dataset.md); }); });
    root.querySelectorAll('[data-ma]').forEach(function (b) { b.addEventListener('click', function () { openAttach(b.dataset.ma); }); });
    return html;
  };

  function openDiff(id) {
    var m = DB.matchRows.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    var app = A();
    var html =
      '<div class="kv" style="margin-bottom:14px"><dt>供应商</dt><dd>' + m.supplier + '</dd>' +
      '<dt>预期 / 票面</dt><dd class="num">' + money(m.expect) + ' / ' + money(m.invoiced) + '</dd>' +
      '<dt>差异原因</dt><dd>' + (m.diffNote || '待确认') + '</dd></div>' +
      '<div class="form-item"><label>处理方式 <em>*</em></label><div class="pick-list">' +
      '<button class="pick" data-how="split"><span class="pick-radio"></span><span class="pick-main"><span class="l1">按票面核销 + 差异挂账</span><span class="l2">4,000 元差异挂「待摊/保证金」科目，跟踪后续补票</span></span></button>' +
      '<button class="pick" data-how="return"><span class="pick-radio"></span><span class="pick-main"><span class="l1">退回供应商补票</span><span class="l2">生成补票通知，本笔保持未核销状态</span></span></button>' +
      '</div></div>';
    app.openModal({ title: '差异处理 · ' + m.prepaidNo, ic: 'scale', body: html, foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-primary" data-mact="save" disabled>' + ic('check', 14) + '确认处理</button>' });
    var how = null, save = document.querySelector('[data-mact="save"]');
    document.querySelectorAll('[data-how]').forEach(function (el) {
      el.addEventListener('click', function () {
        how = el.dataset.how;
        document.querySelectorAll('[data-how]').forEach(function (x) { x.classList.remove('on'); });
        el.classList.add('on'); save.disabled = false;
      });
    });
    document.querySelector('[data-mact="cancel"]').addEventListener('click', function () { app.closeModal(); });
    save.addEventListener('click', function () {
      m.status = 'done';
      m.voucher = 'PZ-20261219-0096';
      m.diffNote = (m.diffNote || '') + '（' + (how === 'split' ? '差异已挂账' : '已退回补票') + '）';
      app.closeModal();
      app.toast(how === 'split' ? '按票面核销完成，差异 4,000 元已挂账留痕' : '已生成补票通知，本笔保持未核销', 'ok');
      A().renderView();
    });
  }

  function openAttach(id) {
    var m = DB.matchRows.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    var app = A();
    var html =
      '<div class="banner banner-warn">' + ic('paperclip', 16) + '<span>' + (m.attachNote || '缺少业务单据') + '。补挂后系统重新校验金额容差，通过即可核销。</span></div>' +
      '<div class="form-item"><label>补挂业务单据 <em>*</em></label><select class="input" id="at-doc">' +
      DB.bizDocs.map(function (d) { return '<option>' + d.id + ' · ' + d.type + ' · ' + d.supplier + '</option>'; }).join('') + '</select></div>' +
      '<div class="form-item" style="margin-top:12px"><label>说明</label><textarea class="input" id="at-note">运输签收单已由采购补录（单号 TSN-2026-0912）</textarea></div>';
    app.openModal({ title: '补挂单据 · ' + m.prepaidNo, ic: 'paperclip', body: html, foot: '<button class="btn btn-outline" data-mact="cancel">取消</button><button class="btn btn-primary" data-mact="save">' + ic('link-2', 14) + '补挂并重校验</button>' });
    document.querySelector('[data-mact="cancel"]').addEventListener('click', function () { app.closeModal(); });
    document.querySelector('[data-mact="save"]').addEventListener('click', function () {
      m.status = 'ready'; m.attachNote = '';
      app.closeModal(); app.toast('单据已补挂，校验通过，可确认核销', 'ok');
      A().renderView();
    });
  }

  /* ================= P7 预警与配置 ================= */
  Views.alert = function (root) {
    var st = S().p7;
    var tabs = [['alerts', '预警列表'], ['dun', '催收记录'], ['comp', '合规检查'], ['perm', '权限与留痕']].map(function (t) {
      return '<button class="' + (st.tab === t[0] ? 'on' : '') + '" data-at="' + t[0] + '">' + t[1] + '</button>';
    }).join('');

    var body = '';
    if (st.tab === 'alerts') {
      body = DB.alerts.map(function (a) {
        return '<div class="alert-row">' +
          '<span class="alert-ic ' + (a.level === 'high' ? 'red' : a.level === 'mid' ? 'amber' : 'gray') + '">' + ic(a.ic, 16) + '</span>' +
          '<span class="alert-main"><span class="l1">' + a.title + '</span><span class="l2">' + a.desc + '</span></span>' +
          '<span class="h-note" style="white-space:nowrap">' + a.time + '</span>' +
          '<button class="btn btn-outline btn-sm" data-nav="' + a.page + '">去处理</button></div>';
      }).join('');
      body = '<div class="card card-b flush">' + body + '</div>';
    } else if (st.tab === 'dun') {
      var logs = [];
      DB.ledger.forEach(function (r) {
        r.dunLog.forEach(function (d) { logs.push({ at: d.at, txt: r.supplier + '（' + r.period + ' 账期）· ' + d.way + '：' + d.note }); });
      });
      logs.sort(function (x, y) { return x.at < y.at ? -1 : 1; });
      body = '<div class="card card-b">' + logs.map(function (l) {
        return '<div class="log-item"><span class="lt">' + l.at + '</span><span class="lc">' + l.txt + '</span></div>';
      }).join('') + '</div><p class="field-hint" style="margin-top:10px">催收节奏规则见「合规检查」页签；升级动作自动抄送采购对接群（演示）。</p>';
    } else if (st.tab === 'comp') {
      var ruleRows = DB.rules.dun.map(function (d) {
        return '<tr><td class="num">' + d.offset + '</td><td>' + d.action + '</td><td>' + d.to + '</td></tr>';
      }).join('');
      body =
        '<div class="card" style="margin-bottom:16px"><div class="card-h"><h3>' + ic('timer', 15) + '催收节奏</h3><span class="h-note">按交票期限（付款日 +15 天）自动触发</span></div>' +
        '<div class="card-b flush table-wrap"><table class="tbl"><thead><tr><th>时间点</th><th>动作</th><th>触达对象</th></tr></thead><tbody>' + ruleRows + '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h3>' + ic('shield-check', 15) + '自动校验规则</h3><button class="btn btn-primary btn-sm" data-act="save-rules">' + ic('check', 13) + '保存并留痕</button></div>' +
        '<div class="card-b">' +
        [['verify', '自动验真'], ['dup', '智能查重'], ['book', '自动入账'], ['tolerance', '核销容差']].map(function (k) {
          var r = DB.rules[k[0]];
          return '<label class="check-line" style="padding:8px 0;border-bottom:1px dashed var(--hairline)"><input type="checkbox" data-rule="' + k[0] + '"' + (r.on ? ' checked' : '') + '> <span><b style="color:var(--ink)">' + k[1] + '</b> · ' + r.txt + '</span></label>';
        }).join('') +
        '</div></div>';
    } else {
      body =
        '<div class="grid g-2b">' +
        '<div class="card"><div class="card-h"><h3>' + ic('users', 15) + '角色权限</h3></div><div class="card-b flush table-wrap"><table class="tbl">' +
        '<thead><tr><th>角色</th><th>可操作</th><th>不可操作</th></tr></thead><tbody>' +
        '<tr><td>采购专员</td><td>查池 / 提单</td><td>审批 / 核销</td></tr>' +
        '<tr><td>应付会计</td><td>验真 / 催收 / 预审</td><td>终审</td></tr>' +
        '<tr><td>财务经理</td><td>审批 / 核销确认 / 规则配置</td><td>—</td></tr>' +
        '<tr><td>员工</td><td>提单配票 / 进度查询</td><td>修改发票状态</td></tr>' +
        '</tbody></table></div></div>' +
        '<div class="card"><div class="card-h"><h3>' + ic('history', 15) + '操作留痕</h3><span class="h-note">全量不可删</span></div><div class="card-b">' +
        DB.permLog.map(function (l) { return '<div class="log-item"><span class="lt">' + l.at + '</span><span class="lc">' + l.txt + '</span></div>'; }).join('') +
        '</div></div></div>';
    }

    var html = '<div class="view"><div class="subtabs">' + tabs + '</div>' + body + '</div>';
    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    root.querySelectorAll('[data-at]').forEach(function (el) {
      el.addEventListener('click', function () { st.tab = el.dataset.at; A().renderView(); });
    });
    root.querySelectorAll('[data-rule]').forEach(function (el) {
      el.addEventListener('change', function () { DB.rules[el.dataset.rule].on = el.checked; });
    });
    var save = root.querySelector('[data-act="save-rules"]');
    if (save) save.addEventListener('click', function () {
      save.disabled = true; save.innerHTML = '保存中…';
      API.saveRules(DB.rules).then(function (res) {
        A().renderView();
        A().toast('规则已保存并留痕 · ' + res.operator + ' · ' + res.logAt, 'ok');
      });
    });
    return html;
  };

  /* ================= P8 发票小助手 ================= */
  var msgs = null;
  function getMsgs() { if (!msgs) msgs = DB.chatSeed.slice(); return msgs; }

  Views.assistant = function (root) {
    var st = S().p8;
    var M = getMsgs();

    /* 工作台「生成风险周报草稿」跳转进来：自动发送一次 */
    if (S().riskWeeklySeed) {
      delete S().riskWeeklySeed;
      setTimeout(function () { send('生成本月风险周报草稿', root); }, 80);
    }

    var bubbles = M.map(function (m) {
      return '<div class="msg ' + (m.role === 'ai' ? 'ai' : 'me') + '"><span class="m-meta">' + m.name + ' · ' + m.time + '</span>' +
        '<span class="m-bubble">' + m.text + '</span>' +
        (m.basis ? '<span class="m-basis">' + ic('database', 12) + ' ' + m.basis + '</span>' : '') +
        '</div>';
    }).join('');

    var chWrap = null; /* 保留扩展位 */

    var scn = DB.scnGroups.map(function (g) {
      return '<div class="scn-group"><h5>' + g.group + '</h5><div class="chipset">' +
        g.items.map(function (it) { return '<button class="chip scn-chip" data-scn="' + it.key + '">' + it.label + '</button>'; }).join('') +
        '</div></div>';
    }).join('');

    var quick = DB.quickChips.map(function (c) {
      return '<button class="chip scn-chip" data-quick="' + c + '">' + c + '</button>';
    }).join('');

    var html =
      '<div class="view"><div class="chat-grid">' +
      '<div class="card chat-panel">' +
      '<div class="chat-head"><div class="who"><span class="chat-avatar">' + ic('bot', 16) + '</span>' +
      '<div><b style="font-size:13.5px;color:var(--ink)">发票小助手</b><div class="chat-ctx">已接入：统一发票池 · 台账 · 规则库（演示知识范围）</div></div></div>' +
      '<div class="seg"><button data-ch="wx"' + (st.channel === 'wx' ? ' class="on"' : '') + '>' + ic('message-circle', 13) + '企业微信</button>' +
      '<button data-ch="web"' + (st.channel === 'web' ? ' class="on"' : '') + '>' + ic('external-link', 13) + '网页端</button></div></div>' +
      '<div class="chat-body" id="chat-body">' + bubbles +
      '<div class="msg ai" id="typing" style="display:none"><span class="m-bubble typing"><i></i><i></i><i></i></span></div></div>' +
      '<div class="chat-chips">' + quick + '</div>' +
      '<div class="chat-input"><input class="input" id="chat-in" placeholder="问问回流率、到期票、待审批…">' +
      '<button class="btn btn-primary" data-act="send">' + ic('send', 14) + '发送</button></div>' +
      '</div>' +
      '<div class="chat-rail card" style="padding:6px 0">' + scn + '</div>' +
      '</div></div>';

    if (root) root.innerHTML = html;
    if (!mounted(root)) return html;

    function scrollEnd() { var b = root.querySelector('#chat-body'); if (b) b.scrollTop = b.scrollHeight; }
    scrollEnd();

    root.querySelectorAll('[data-ch]').forEach(function (el) {
      el.addEventListener('click', function () { st.channel = el.dataset.ch; A().renderView(); });
    });

    function nowTime() { return '14:3' + (1 + Math.floor(Math.random() * 8)); }
    function push(role, text, basis) { getMsgs().push({ role: role, name: role === 'ai' ? '发票小助手' : '我', time: nowTime(), text: text, basis: basis }); }

    function send(text, ctx) {
      text = (text || '').trim();
      if (!text) return;
      /* 起草提单：预填后跳转提单工作台 */
      if (/起草|提单预填/.test(text) && ctx !== 'reply-only') {
        push('user', text);
        push('ai', '已按最近验真通过的发票预填提单：\n· 迅达电子 INV-2026-0341 · 128,000 元（12-28 到期）\n已跳转提单工作台，请确认业务信息后提交。');
        S().p4Draft = true;
        S().lastDraftNote = '已按最近验真通过的发票（迅达电子 INV-2026-0341 · 128,000 元）预填，请确认业务信息后提交。';
        A().navigate('submit');
        return;
      }
      push('user', text);
      renderMsgs(ctx || root);
      var tp = root.querySelector('#typing');
      if (tp) tp.style.display = '';
      scrollEnd();
      API.assistantReply(text).then(function (reply) {
        push('ai', reply, /回流|风险|差异/.test(reply) ? '数据来源：统一发票池 + 交票台账（截至 ' + DB.TODAY + '）' : '');
        renderMsgs(root);
      });
    }

    function renderMsgs(ctx) {
      var body = (ctx || root).querySelector('#chat-body');
      if (!body) return;
      var typing = body.querySelector('#typing');
      body.innerHTML = getMsgs().map(function (m) {
        return '<div class="msg ' + (m.role === 'ai' ? 'ai' : 'me') + '"><span class="m-meta">' + m.name + ' · ' + m.time + '</span>' +
          '<span class="m-bubble">' + m.text + '</span>' +
          (m.basis ? '<span class="m-basis">' + ic('database', 12) + ' ' + m.basis + '</span>' : '') +
          '</div>';
      }).join('') + (typing ? typing.outerHTML : '');
      var b2 = (ctx || root).querySelector('#chat-body');
      if (b2) b2.scrollTop = b2.scrollHeight;
    }

    /* 场景 chips（限定 .chat-rail 内）与快捷 chips */
    root.querySelectorAll('.chat-rail .scn-chip').forEach(function (el) {
      el.addEventListener('click', function () {
        var k = el.dataset.scn;
        if (k === 'draft') { send('帮我起草提单'); return; }
        if (k === 'check') { send('提单前合规检查'); return; }
        if (k === 'summary') { send('汇总待审批单'); return; }
        if (k === 'match') { send('找出核销差异'); return; }
        if (k === 'risk') { send('生成本月风险周报草稿'); return; }
      });
    });
    root.querySelectorAll('[data-quick]').forEach(function (el) {
      el.addEventListener('click', function () { send(el.dataset.quick); });
    });

    var input = root.querySelector('#chat-in');
    var btn = root.querySelector('[data-act="send"]');
    if (btn) btn.addEventListener('click', function () { send(input.value); input.value = ''; });
    if (input) input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { send(input.value); input.value = ''; }
    });
    return html;
  };
})();
