/* views-b.js · P5 财务审核台 / P6 月结匹配台 / P7 预警与配置 / P8 发票小助手 */
window.Views = window.Views || {};
(function () {
  /* 求值时捕获全局引用到闭包，运行期不依赖全局对象（对异常沙箱环境免疫） */
  const Views = window.Views;
  const DB = window.DB;
  const API = window.API;
  const A = () => window.App || document.documentElement.__app;
  const S = () => A().state;
  const invById = (id) => DB.invoices.find(x => x.id === id);

  /* ============ P5 财务审核台 ============ */
  Views.review = async function (root) {
    if (!S().p5) S().p5 = { sel: 'r1', type: 'all' };
    const st = S().p5;

    const typeChips = [['all', '全部'], ['报销单', '报销单'], ['预付核销', '预付核销'], ['月结复核', '月结复核']];
    root.innerHTML = `
      <div class="view">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="chipset" id="rv-type">${typeChips.map(([v, t]) => `<button class="chip ${st.type === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
            <div class="search" style="min-width:180px">${A().ic('search', 14)}<input id="rv-q" placeholder="单号 / 经办人"></div>
          </div>
          <span style="font-size:12px;color:var(--text-sub)">待审核 <b style="color:var(--primary)">12</b> 笔 · 本周已审 27 笔 · 平均时长 1.8 天</span>
        </div>
        <div class="review-grid">
          <div class="card"><div class="card-b flush" id="rv-list"></div></div>
          <div id="rv-detail"></div>
        </div>
      </div>`;

    document.getElementById('rv-type').querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      st.type = b.dataset.v;
      document.getElementById('rv-type').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      renderList(); renderDetail();
    }));

    function reviewInvoices(r) {
      if (r.id === 'r4') {
        return [{ no: 'INV-7712', type: '数电票 · 增值税专用发票', seller: '丙服务中心', amount: 26000, net: 24528.30, tax: 1471.70, date: '2026-12-15', verify: '通过', dup: '唯一' }];
      }
      return r.invoices.map(invById);
    }

    function renderList() {
      const qEl = document.getElementById('rv-q');
      const q = qEl ? qEl.value.trim() : '';
      const rows = DB.reviews.filter(r => (st.type === 'all' || r.type === st.type) && (!q || (r.no + r.person + r.dept).includes(q)));
      document.getElementById('rv-list').innerHTML = rows.map(r => `
        <button class="rv-item ${st.sel === r.id ? 'on' : ''}" data-rv="${r.id}">
          <div class="rv-main">
            <div class="l1"><span class="mono">${r.no}</span><span class="tag ${r.tag}">${r.tagTxt}</span><span class="tag tag-gray">${r.type}</span></div>
            <div class="l2">${A().esc(r.person)} · ${A().esc(r.dept)} · ${A().esc(r.purpose.slice(0, 14))}…</div>
          </div>
          <span class="rv-amt">${A().money(r.amount)}</span>
        </button>`).join('') || `<div class="state-box"><div class="state-ic">${A().ic('inbox', 20)}</div><h4>无匹配单据</h4></div>`;
      document.getElementById('rv-list').querySelectorAll('[data-rv]').forEach(b => b.addEventListener('click', () => {
        st.sel = b.dataset.rv; renderList(); renderDetail();
      }));
    }

    function renderDetail() {
      const box = document.getElementById('rv-detail');
      const r = DB.reviews.find(x => x.id === st.sel);
      if (!r) { box.innerHTML = '<div class="card"><div class="state-box"><h4>请选择左侧单据</h4></div></div>'; return; }
      const invs = reviewInvoices(r);

      box.innerHTML = `
        <div class="card">
          <div class="card-h">
            <h3><span class="mono">${r.no}</span>${r.type}<span class="tag ${r.tag}" style="margin-left:6px">${r.tagTxt}</span></h3>
            <span class="h-note">经办人 ${A().esc(r.person)} · ${A().esc(r.dept)}</span>
          </div>
          <div class="card-b">
            ${r.holdVerify ? `<div class="banner banner-warn">${A().ic('clock', 16)}<div><b>待复验：</b>官方查验接口排队超限，本单已标注「待复验」；复验通过前系统不放行，不得直接审核通过。</div>
              <button class="btn btn-outline btn-sm" id="rv-reverify" style="margin-left:auto">${A().ic('refresh-cw', 12)}重新查验</button></div>` : ''}
            ${r.done ? `<div class="banner banner-ok">${A().ic('circle-check', 16)}<div><b>已审核通过并回写 ERP：</b>凭证号 <b class="mono">${r.done.voucherNo}</b> · 回执「回执成功」· ${A().esc(r.done.time)}（对账任务已生成）</div></div>` : ''}
            ${r.rejected ? `<div class="banner banner-danger">${A().ic('circle-x', 16)}<div><b>已退回补正：</b>${A().esc(r.rejected)} · 已通知经办人，发票释放占用</div></div>` : ''}

            <div class="grid g-2b">
              <div>
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin-bottom:10px">${A().ic('receipt-text', 13)} 发票要素</div>
                ${invs.map(v => `
                  <div class="inv-sheet" style="margin-bottom:10px">
                    <div class="inv-sheet-h" style="padding:10px 14px"><b style="font-size:12px;letter-spacing:.05em">${A().esc(v.type)}</b><span>${v.date}</span></div>
                    <div class="inv-sheet-b" style="padding:10px 14px">
                      <div class="inv-line"><span>发票号码</span><b class="mono">${v.no}</b></div>
                      <div class="inv-line"><span>销方</span><b>${A().esc(v.seller)}</b></div>
                      <div class="inv-line"><span>金额 / 税额</span><b class="num">¥${v.net.toFixed(2)} + ¥${v.tax.toFixed(2)}</b></div>
                      <div class="inv-line" style="border-top:1px dashed var(--hairline-strong);padding-top:6px"><span>价税合计</span><b class="num">¥${v.amount.toFixed(2)}</b></div>
                    </div>
                  </div>`).join('')}
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <span class="tag tag-info">${A().ic('circle-check', 12)}验真通过</span>
                  <span class="tag tag-info">${A().ic('shield-check', 12)}查重唯一</span>
                  <span class="tag tag-gray">事由：${A().esc(r.purpose)}</span>
                </div>
              </div>
              <div>
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin-bottom:10px">${A().ic('link-2', 13)} 匹配结果</div>
                <dl class="kv">${Object.entries(r.match).map(([k2, v2]) => `<dt>${k2}</dt><dd>${A().esc(v2)}</dd>`).join('')}</dl>
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin:16px 0 8px">${A().ic('wallet', 13)} 凭证预览</div>
                <div class="voucher">
                  <div class="v-head">${A().esc(r.voucher.head)}</div>
                  ${r.voucher.lines.map(([l, v]) => `<div class="v-line"><span>${l}</span><span class="num">¥${v.toFixed(2)}</span></div>`).join('')}
                  <div class="v-line v-total"><span>合计</span><span class="num">¥${r.voucher.total.toFixed(2)}</span></div>
                </div>
              </div>
            </div>

            <div class="banner banner-ai" style="margin-top:16px">${A().ic('sparkles', 16)}<div><b>发票小助手 · 审核辅助摘要：</b>${A().esc(r.ai)}</div></div>

            <div style="display:flex;gap:10px;justify-content:flex-end;border-top:1px solid var(--hairline);padding-top:14px">
              <button class="btn btn-outline" id="rv-relink">${A().ic('link-2', 14)}人工调整关联</button>
              <button class="btn btn-danger" id="rv-reject" ${r.done || r.rejected ? 'disabled' : ''}>退回补正</button>
              <button class="btn btn-primary" id="rv-approve" ${r.done || r.rejected || r.holdVerify ? 'disabled' : ''}>${A().ic('clipboard-check', 14)}${r.done ? '已回写 ERP' : '审核通过并回写 ERP'}</button>
            </div>
          </div>
        </div>`;

      const ap = box.querySelector('#rv-approve');
      if (ap && !ap.disabled) ap.addEventListener('click', () => {
        A().confirm({
          title: '审核通过确认', icon: 'clipboard-check',
          body: `通过后系统将自动回写<b>金蝶云星空 V9.1</b>：${r.type === '预付核销' ? '核销预付' : r.type === '月结复核' ? '生成应付并纳入付款计划' : '生成凭证并安排付款'}，取回凭证号后对账；发票将置「已入账 / 已核销」锁定，不可再提交。`,
          onOk: async () => {
            ap.disabled = true; ap.innerHTML = '回写中…';
            const res = (await API.approveAndWriteback(r.id)).data;
            r.done = { ...res, time: DB.TODAY + ' ' + new Date().toTimeString().slice(0, 5) };
            r.tag = 'tag-primary'; r.tagTxt = '已通过';
            DB.rules.audit.unshift({ t: '12-19 ' + new Date().toTimeString().slice(0, 5), c: `应付会计 · ${r.no} 审核通过，回写凭证 ${res.voucherNo}（回执成功）` });
            A().toast(`已回写 ERP：凭证号 ${res.voucherNo}，对账回执成功`, 'ok');
            renderList(); renderDetail();
          },
        });
      });

      const rj = box.querySelector('#rv-reject');
      if (rj && !rj.disabled) rj.addEventListener('click', () => {
        A().modal({
          title: '退回补正', icon: 'circle-x',
          body: `<div class="form-item"><label>退回原因 <em>*</em></label>
            <textarea class="input" id="rj-reason" placeholder="如：发票金额与报销单不符 / 缺少审批附件 / 事由填写不完整"></textarea></div>
            <p class="field-hint" style="margin-top:10px">退回后发票释放占用并通知经办人补正；退回原因写入审计日志。</p>`,
          footer: `<button class="btn btn-outline" data-close>取消</button><button class="btn btn-danger" id="rj-ok">确认退回</button>`,
          onMount: (m) => m.querySelector('#rj-ok').addEventListener('click', () => {
            r.rejected = m.querySelector('#rj-reason').value || '要素不完整，请补正后重新提交';
            r.tag = 'tag-danger'; r.tagTxt = '已退回';
            A().closeModal(); A().toast('已退回补正，通知经办人（留痕）', 'warn');
            renderList(); renderDetail();
          }),
        });
      });

      const rl = box.querySelector('#rv-relink');
      if (rl) rl.addEventListener('click', () => {
        A().modal({
          title: '人工调整关联', icon: 'link-2',
          body: `<div class="form-grid">
              <div class="form-item full"><label>关联业务单</label>
                <select class="input" id="rl-doc"><option>YF-2026-0317 · 甲科技有限公司 · 预付 ¥12,000</option><option>YF-2026-0321 · 己物流运输 · 预付 ¥8,800</option><option>新建报销单（员工垫付）</option></select></div>
              <div class="form-item"><label>匹配方式</label><select class="input" id="rl-way"><option>人工指定</option><option>自动匹配（重跑规则）</option></select></div>
              <div class="form-item"><label>本次核销金额</label><input class="input" value="${r.amount.toFixed(2)}"></div>
            </div>
            <p class="field-hint" style="margin-top:10px">自动匹配不上时转人工挂接；调整关系与操作人全程留痕。</p>`,
          footer: `<button class="btn btn-outline" data-close>取消</button><button class="btn btn-primary" id="rl-ok">保存调整</button>`,
          onMount: (m) => m.querySelector('#rl-ok').addEventListener('click', () => {
            A().closeModal(); A().toast('票单关联已人工调整并留痕', 'ok');
          }),
        });
      });

      const rvBtn = box.querySelector('#rv-reverify');
      if (rvBtn) rvBtn.addEventListener('click', async () => {
        rvBtn.textContent = '查验中…'; rvBtn.disabled = true;
        await new Promise(r2 => setTimeout(r2, 900));
        r.holdVerify = false; r.tag = 'tag-gray'; r.tagTxt = '待审';
        A().toast('复验完成：通过（官方查验渠道 · 留痕），已解除放行限制', 'ok');
        renderList(); renderDetail();
      });
    }

    const qEl = document.getElementById('rv-q');
    if (qEl) qEl.addEventListener('input', () => { renderList(); });

    renderList(); renderDetail();
  };

  /* ============ P6 月结匹配台 ============ */
  Views.match = async function (root) {
    if (!S().p6) S().p6 = {};
    const rows = DB.matchRows;
    const stat = (txt) => rows.filter(r => r.status.indexOf(txt) > -1).length;

    root.innerHTML = `
      <div class="view">
        <div class="banner banner-warn">${A().ic('scale', 16)}<div>三单匹配 = <b>发票 ⇆ 采购订单 ⇆ 入库验收单</b>；数量 / 金额 / 税率任一不符即差异挂起，转人工核对，处理后重新匹配；确认入账后回写 ERP 生成应付并纳入付款计划。</div></div>
        <div class="card">
          <div class="card-h"><h3>${A().ic('scale', 15)}月结对账 · 三单匹配</h3>
            <span style="display:flex;gap:6px">
              <span class="tag tag-warn">待匹配 ${stat('待匹配')}</span><span class="tag tag-gray">待复核 ${stat('待复核')}</span>
              <span class="tag tag-danger">差异挂起 ${stat('差异挂起')}</span><span class="tag tag-primary">匹配通过 ${stat('匹配通过')}</span>
            </span></div>
          <div class="card-b flush"><div class="table-wrap"><table class="tbl">
            <thead><tr><th>发票</th><th>采购订单 PO</th><th>入库单</th><th>金额匹配</th><th>数量匹配</th><th>状态</th><th class="r">操作</th></tr></thead>
            <tbody id="m-body"></tbody>
          </table></div></div>
        </div>
      </div>`;

    const body = document.getElementById('m-body');
    function renderRows() {
      body.innerHTML = rows.map(m => `
        <tr>
          <td class="mono">${m.inv}<span class="sub">${A().esc(m.seller)}</span></td>
          <td class="mono">${m.po}${m.poAmt ? `<span class="sub num">${A().money(m.poAmt)}</span>` : ''}</td>
          <td class="mono">${m.rk}</td>
          <td class="amt">${A().money(m.invAmt)}</td>
          <td><span class="tag ${m.amtTag}">${m.amtTxt}</span></td>
          <td><span class="tag ${m.qtyTag}">${m.qtyTxt}</span></td>
          <td><span class="tag ${m.stTag}">${m.status}</span></td>
          <td><div class="ops">
            ${m.act === 'confirm' ? `<button class="btn btn-primary btn-sm" data-act="confirm" data-id="${m.id}" ${m.status.indexOf('已入账') > -1 ? 'disabled' : ''}>确认入账</button>` : ''}
            ${m.act === 'diff' ? `<button class="btn btn-danger btn-sm" data-act="diff" data-id="${m.id}">处理差异</button>` : ''}
            ${m.act === 'attach' ? `<button class="btn btn-outline btn-sm" data-act="attach" data-id="${m.id}">人工挂接</button>` : ''}
            ${m.status.indexOf('已入账') > -1 ? '<span class="tag tag-gray">已生成应付</span>' : ''}
          </div></td>
        </tr>`).join('');
      bindOps();
    }

    function bindOps() {
      body.querySelectorAll('[data-act]').forEach(b => {
        const m = rows.find(x => x.id === b.dataset.id);
        if (b.dataset.act === 'confirm') b.addEventListener('click', () => {
          A().confirm({
            title: '确认入账', icon: 'clipboard-check',
            body: `发票 <b>${m.inv}</b>（${A().esc(m.seller)} · ${A().money(m.invAmt)}）与 ${m.po} / ${m.rk} 三单一致。确认后回写 ERP 生成应付凭证并纳入付款计划，发票锁定。`,
            onOk: async () => {
              b.disabled = true; b.textContent = '回写中…';
              await API.confirmMatch(m.id);
              m.status = '已入账 · 待付款'; m.stTag = 'tag-primary'; m.act = 'done';
              A().toast(`已回写 ERP：应付凭证生成，纳入付款计划（${m.inv}）`, 'ok');
              renderRows();
            },
          });
        });
        if (b.dataset.act === 'diff') b.addEventListener('click', () => {
          A().modal({
            wide: true, title: `差异处理 · ${m.inv}`, icon: 'alert-triangle',
            body: `
              <div class="inv-sheet" style="margin-bottom:14px">
                <div class="inv-sheet-b" style="padding:12px 16px">
                  <div class="inv-line"><span>发票金额</span><b class="num">¥${m.invAmt.toFixed(2)}</b></div>
                  <div class="inv-line"><span>采购订单 ${m.po}</span><b class="num">¥${m.poAmt.toFixed(2)}</b></div>
                  <div class="inv-line"><span>入库单 ${m.rk}</span><b class="num">${m.qtyTxt}</b></div>
                  <div class="inv-line" style="border-top:1px dashed var(--hairline-strong);padding-top:8px;color:var(--danger)"><span><b>差异金额</b></span><b class="num">${m.amtTxt}</b></div>
                </div>
              </div>
              <div class="form-item"><label>处理方式 <em>*</em></label>
                <div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">
                  <label class="check-line"><input type="radio" name="diff-way" checked>按订单金额人工调整，差异转入待摊 / 冲减（需财务主管复核）</label>
                  <label class="check-line"><input type="radio" name="diff-way">退回供应商补票或红冲重开</label>
                  <label class="check-line"><input type="radio" name="diff-way">继续挂起，与供应商对账后处理（挂起超 7 天升级提醒）</label>
                </div></div>
              <p class="field-hint" style="margin-top:10px">处理后单据重新进入三单匹配；全部动作留痕。</p>`,
            footer: `<button class="btn btn-outline" data-close>取消</button><button class="btn btn-primary" id="diff-ok">提交处理</button>`,
            onMount: (mm) => mm.querySelector('#diff-ok').addEventListener('click', () => {
              const way = mm.querySelector('input[name="diff-way"]:checked').parentElement.textContent.trim().slice(0, 12);
              m.status = '已处理 · ' + way; m.stTag = 'tag-primary'; m.act = 'done';
              DB.rules.audit.unshift({ t: '12-19 ' + new Date().toTimeString().slice(0, 5), c: `应付会计 · ${m.inv} 差异处理：${way}` });
              A().closeModal(); A().toast('差异处理已提交，单据重新进入匹配流程（留痕）', 'ok');
              renderRows();
            }),
          });
        });
        if (b.dataset.act === 'attach') b.addEventListener('click', () => {
          A().modal({
            title: `人工挂接 · ${m.inv}`, icon: 'link-2',
            body: `<div class="form-grid">
                <div class="form-item full"><label>采购订单</label><select class="input"><option>PO-5538 · 癸贸易有限公司 · 展位搭建 ¥15,600</option><option>PO-5520 · 丙服务中心 ¥26,000</option></select></div>
                <div class="form-item full"><label>入库 / 验收单</label><select class="input"><option>RK-8849 · 验收通过（2026-12-16）</option><option>暂无入库单（服务类挂接）</option></select></div>
              </div>
              <div class="banner banner-warn" style="margin-top:12px">${A().ic('alert-triangle', 16)}<div>该销方为<b>走逃异常</b>供应商：挂接后建议暂缓付款并评估进项转出。</div></div>`,
            footer: `<button class="btn btn-outline" data-close>取消</button><button class="btn btn-primary" id="at-ok">保存挂接</button>`,
            onMount: (mm) => mm.querySelector('#at-ok').addEventListener('click', () => {
              m.status = '待复核（人工挂接）'; m.stTag = 'tag-gray'; m.act = 'confirm';
              A().closeModal(); A().toast('人工挂接已保存，进入待复核（留痕）', 'ok'); renderRows();
            }),
          });
        });
      });
    }

    renderRows();
  };

  /* ============ P7 预警与配置 ============ */
  Views.alert = async function (root) {
    if (!S().p7) S().p7 = { tab: 'alerts' };
    const st = S().p7;
    const tabs = [['alerts', '预警中心'], ['dun', '催办规则'], ['comp', '合规规则'], ['perm', '权限与主数据']];
    root.innerHTML = `
      <div class="view">
        <div class="subtabs">${tabs.map(([v, t]) => `<button data-tab="${v}" class="${st.tab === v ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div id="p7-body"></div>
      </div>`;
    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      st.tab = b.dataset.tab;
      root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      renderTab();
    }));

    function saveFlow(what) {
      A().confirm({
        title: '保存配置', icon: 'sliders',
        body: `${what}将<b>即时生效</b>并写入审计日志（操作人 · 时间 · 变更内容）。催收 / 查重口径变更建议同步更新制度文本。`,
        onOk: async () => {
          await API.saveRules({});
          DB.rules.audit.unshift({ t: '12-19 ' + new Date().toTimeString().slice(0, 5), c: `财务主管 · 保存${what}（变更留痕）` });
          A().toast(`${what}已保存并留痕，即刻生效`, 'ok');
          if (st.tab === 'perm') renderTab();
        },
      });
    }

    function renderTab() {
      const body = document.getElementById('p7-body');
      if (st.tab === 'alerts') {
        body.innerHTML = `
          <div class="card">
            <div class="card-h"><h3>${A().ic('shield-alert', 15)}预警中心</h3><span class="h-note">预警类型：红冲 / 作废 / 销方走逃 / 重复占用 / 查验失败 / 回写失败</span></div>
            <div class="card-b flush" id="al-list"></div>
          </div>`;
        const list = document.getElementById('al-list');
        function renderAlerts() {
          list.innerHTML = DB.alerts.map(a => `
            <div class="alert-row" data-a="${a.id}" style="${a.done ? 'opacity:.55' : ''}">
              <div class="alert-ic ${a.icon}">${A().ic(a.icon === 'red' ? 'alert-triangle' : a.icon === 'amber' ? 'clock' : 'ban', 16)}</div>
              <div class="alert-main">
                <div class="l1"><span class="tag ${a.icon === 'red' ? 'tag-danger' : a.icon === 'amber' ? 'tag-partner' : 'tag-gray'}">${a.kind}</span>${A().esc(a.title)}</div>
                <div class="l2">${A().esc(a.desc)}${a.done ? ' · <b style="color:var(--primary)">已处理</b>' : ''}</div>
              </div>
              <div class="alert-act">${a.done ? '<span class="tag tag-primary">已留痕关闭</span>' : a.actions.map(x => `<button class="btn ${x.act === 'alertManual' || x.act === 'alertTodo' ? 'btn-danger' : 'btn-outline'} btn-sm" data-x="${x.act}" data-aid="${a.id}">${x.txt}</button>`).join('')}</div>
            </div>`).join('');
          list.querySelectorAll('[data-x]').forEach(b => b.addEventListener('click', async () => {
            const act = b.dataset.x;
            if (act === 'alertTodo') { A().toast('已生成处置待办并通知应付会计（留痕）', 'ok'); }
            else if (act === 'alertManual') { A().toast('已转人工补偿待办：补偿完成后可重推回写', 'warn'); }
            else if (act === 'alertRetry') {
              b.disabled = true; b.textContent = '重试中…';
              await new Promise(r => setTimeout(r, 900));
              A().toast('回写成功：凭证 记-…0087 已生成，回执成功，对账通过', 'ok');
            }
            else if (act === 'alertReverify') {
              b.disabled = true; b.textContent = '查验中…';
              await new Promise(r => setTimeout(r, 900));
              A().toast('复验完成：通过（官方查验渠道），已解除待复验标注', 'ok');
            }
            else if (act === 'alertView') { A().toast('演示：打开发票原件预览与元数据', 'ok'); return; }
            else if (act === 'alertViewOcc') { A().navigate('pool'); return; }
            else if (act === 'alertDone') { A().toast('已标记处理并关闭预警（留痕）', 'ok'); }
            const a = DB.alerts.find(x => x.id === b.dataset.aid);
            if (a && act !== 'alertView' && act !== 'alertViewOcc') { a.done = true; renderAlerts(); }
          }));
        }
        renderAlerts();
        return;
      }

      if (st.tab === 'dun') {
        const R = DB.rules;
        body.innerHTML = `
          <div class="grid g-2a">
            <div class="card">
              <div class="card-h"><h3>${A().ic('bell', 15)}催办规则配置</h3><span class="h-note">交票期限与升级级数后台可配置</span></div>
              <div class="card-b">
                <div class="form-grid">
                  <div class="form-item"><label>预付款应交票期限（天） <em>*</em></label>
                    <div style="display:flex;gap:8px;align-items:center"><input class="input" type="number" id="cfg-deadline" value="${R.deadline}" style="width:110px"><span class="field-hint">默认付款后半个月（15 天）</span></div></div>
                  <div class="form-item"><label>承诺回票未兑现</label>
                    <select class="input"><option>到期当日再次提醒（不自动核销）</option><option>到期次日直接升级</option></select></div>
                </div>
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin:16px 0 8px">升级级数</div>
                <div class="table-wrap"><table class="tbl"><thead><tr><th>级数</th><th>升级对象</th><th>触发条件</th><th>通知渠道</th></tr></thead>
                  <tbody id="cfg-levels">${R.levels.map(l => `<tr><td><span class="tag tag-partner">${l.lv}</span></td><td>${l.target}</td><td>${l.trigger}</td><td>${l.channel}</td></tr>`).join('')}</tbody></table></div>
                <button class="btn btn-outline btn-sm" id="cfg-add" style="margin-top:10px">${A().ic('users', 12)}添加一级</button>
                <div class="banner banner-warn" style="margin-top:14px;margin-bottom:0">${A().ic('circle-alert', 16)}<div>${A().esc(R.freezeNote)}</div></div>
              </div>
            </div>
            <div class="card">
              <div class="card-h"><h3>${A().ic('history', 15)}最近变更留痕</h3><span class="h-note">审计日志</span></div>
              <div class="card-b" id="cfg-audit">${R.audit.map(l => `<div class="log-item"><span class="lt">${l.t}</span><span class="lc">${A().esc(l.c)}</span></div>`).join('')}</div>
            </div>
          </div>`;
        body.querySelector('#cfg-add').addEventListener('click', () => {
          const lv = 'L' + (R.levels.length + 1);
          R.levels.push({ lv, target: '更高层级', trigger: '逾期 30 天', channel: '企业微信 + 邮件' });
          A().toast('演示：已添加 ' + lv + '（保存后生效）', 'ok');
          renderTab();
        });
        const saveBar = document.createElement('div');
        saveBar.style.cssText = 'display:flex;justify-content:flex-end;margin-top:16px';
        saveBar.innerHTML = '<button class="btn btn-primary" id="cfg-save">保存规则配置</button>';
        body.querySelector('.card').appendChild(saveBar);
        saveBar.querySelector('#cfg-save').addEventListener('click', () => {
          R.deadline = parseInt(body.querySelector('#cfg-deadline').value, 10) || 15;
          saveFlow('催办规则');
        });
        return;
      }

      if (st.tab === 'comp') {
        const R = DB.rules;
        body.innerHTML = `
          <div class="grid g-2a">
            <div class="card">
              <div class="card-h"><h3>${A().ic('shield-check', 15)}合规规则配置</h3><span class="h-note">先控后付：校验前置，异常票据不进审批流</span></div>
              <div class="card-b">
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin-bottom:8px">查重规则（口径确认 2026-12-19）</div>
                <ul style="list-style:none;font-size:12.5px;color:var(--text)">
                  ${R.dupRules.map(x => `<li style="padding:5px 0;border-bottom:1px dashed var(--hairline)">${A().ic('check', 12)}　${A().esc(x)}</li>`).join('')}
                </ul>
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin:16px 0 8px">校验开关</div>
                <div style="display:flex;flex-direction:column;gap:10px">
                  <label class="check-line"><input type="checkbox" ${R.compliance.buyerCheck ? 'checked' : ''} id="cp1">购方抬头必须为本公司名称与税号</label>
                  <label class="check-line"><input type="checkbox" ${R.compliance.serialHint ? 'checked' : ''} id="cp2">连号发票提交时提示核对</label>
                  <label class="check-line"><input type="checkbox" ${R.compliance.fullDup ? 'checked' : ''} id="cp3">全公司历史已入账 + 在途全量查重</label>
                </div>
                <div style="font-size:12.5px;font-weight:650;color:var(--ink);margin:16px 0 8px">禁报类目黑名单</div>
                <div class="chipset" id="cp-blist">${R.compliance.blacklist.map((b, i) => `<span class="chip">${A().esc(b)} <button data-i="${i}" style="color:var(--danger);font-weight:700">×</button></span>`).join('')}</div>
                <div style="display:flex;gap:8px;margin-top:10px">
                  <input class="input" id="cp-new" placeholder="新增禁报类目，如：超标差旅" style="flex:1">
                  <button class="btn btn-outline" id="cp-add">添加</button>
                </div>
              </div>
            </div>
            <div class="card">
              <div class="card-h"><h3>${A().ic('zap', 15)}非标票种专用规则</h3><span class="h-note">全部票种纳入</span></div>
              <div class="card-b">
                <dl class="kv">
                  <dt>铁路电子客票</dt><dd>乘车人 + 车次 + 日期生成查重键；按 9% 计算抵扣</dd>
                  <dt>航空行程单</dt><dd>行程日期 + 票号；按 9% 计算抵扣</dd>
                  <dt>财政票据</dt><dd>票据代码 + 号码查重；不涉及进项抵扣</dd>
                  <dt>境外票据</dt><dd>无统一查验渠道：形式审查 + 合同号 + 金额 + 日期生成内部唯一键；涉及代扣代缴提示</dd>
                  <dt>纸质票据</dt><dd>扫描 OCR + 人工确认要素；代码 + 号码唯一主键</dd>
                </dl>
                <div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn btn-primary" id="cp-save">保存合规配置</button></div>
              </div>
            </div>
          </div>`;
        body.querySelector('#cp-save').addEventListener('click', () => {
          R.compliance.buyerCheck = body.querySelector('#cp1').checked;
          R.compliance.serialHint = body.querySelector('#cp2').checked;
          R.compliance.fullDup = body.querySelector('#cp3').checked;
          saveFlow('合规规则');
        });
        body.querySelector('#cp-blist').querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => {
          R.compliance.blacklist.splice(+b.dataset.i, 1); renderTab();
        }));
        body.querySelector('#cp-add').addEventListener('click', () => {
          const v = body.querySelector('#cp-new').value.trim();
          if (v) { R.compliance.blacklist.push(v); renderTab(); }
        });
        return;
      }

      const R = DB.rules;
      body.innerHTML = `
        <div class="grid g-2a">
          <div class="card">
            <div class="card-h"><h3>${A().ic('users', 15)}角色权限</h3><span class="h-note">按角色分权 · 例外审批留痕</span></div>
            <div class="card-b flush"><div class="table-wrap"><table class="tbl">
              <thead><tr><th>角色</th><th>主要职责</th><th>关键动作</th></tr></thead>
              <tbody>
                <tr><td>业务员工 / 经办人</td><td>及时交票、业务真实性</td><td>提单配票、取票上传、响应催办、补正</td></tr>
                <tr><td>部门负责人</td><td>督促清收、参与审批</td><td>审批、接收逾期升级提醒</td></tr>
                <tr><td>应付 / 费用会计</td><td>复核、匹配确认、异常处理</td><td>审核台复核、人工挂接、退回、确认入账</td></tr>
                <tr><td>财务主管</td><td>规则维护、例外审批</td><td>规则配置、例外审批、看板查看</td></tr>
                <tr><td>系统管理员</td><td>账号权限、接口维护</td><td>权限、接口、字典配置与日志审计</td></tr>
              </tbody></table></div></div>
          </div>
          <div class="stack">
            <div class="card">
              <div class="card-h"><h3>${A().ic('database', 15)}主数据同步（ERP / SRM）</h3><span class="h-note">定时 + 事件触发</span></div>
              <div class="card-b flush">${R.sync.map(s => `
                <div class="alert-row"><div class="alert-ic gray">${A().ic('database', 15)}</div>
                  <div class="alert-main"><div class="l1">${s.obj}</div><div class="l2">${s.cnt} · 最近同步 ${s.time}</div></div>
                  <span class="tag ${s.tag}">${s.state}</span></div>`).join('')}</div>
            </div>
            <div class="card">
              <div class="card-h"><h3>${A().ic('history', 15)}审计日志</h3><span class="h-note">操作 · 变更 · 异常 全程留痕</span></div>
              <div class="card-b" id="perm-audit">${R.audit.slice(0, 6).map(l => `<div class="log-item"><span class="lt">${l.t}</span><span class="lc">${A().esc(l.c)}</span></div>`).join('')}</div>
            </div>
          </div>
        </div>`;
    }

    renderTab();
  };

  /* ============ P8 发票小助手会话台 ============ */
  Views.assistant = async function (root) {
    if (!S().p8) S().p8 = { channel: 'wx', msgs: null, busy: false };
    const st = S().p8;
    if (!st.msgs) st.msgs = DB.chatSeed.slice();

    root.innerHTML = `
      <div class="view">
        <div class="chat-grid">
          <div class="card chat-panel">
            <div class="chat-head">
              <div class="who">
                <span class="chat-avatar">${A().ic('bot', 16)}</span>
                <div>
                  <div style="font-size:13.5px;font-weight:650;color:var(--ink)">发票小助手</div>
                  <div class="chat-ctx">企业微信机器人 ⇆ 控制台内嵌 · 双通道会话互通 · 本地大模型，数据不出内网</div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <div class="seg" id="as-ch">
                  <button data-v="wx" class="${st.channel === 'wx' ? 'on' : ''}">${A().ic('message-square', 13)}企业微信机器人</button>
                  <button data-v="web" class="${st.channel === 'web' ? 'on' : ''}">${A().ic('bot', 13)}控制台内嵌</button>
                </div>
                <span class="chip chip-gray" style="font-size:11px;padding:3px 9px">当前关联：YF-2026-0317 · 甲科技 · ¥12,000</span>
              </div>
            </div>
            <div class="chat-body" id="as-body"></div>
            <div class="chat-chips" id="as-chips">
              ${[['生成提单草稿', 'draft'], ['提交前合规自查', '能不能报销这张发票？帮我自查'], ['查询单据进度', '我的报销单到哪一步了？'], ['账龄与回流问答', '本周账龄和回流率怎么样？'], ['回写失败解释', 'ERP 回写失败是什么原因？']].map(([t, q]) => `<button class="chip scn-chip" data-q="${A().esc(q)}" data-t="${t}">${A().ic('sparkles', 11)}${t}</button>`).join('')}
            </div>
            <div class="chat-input">
              <input class="input" id="as-in" placeholder="对话交票、查进度、合规自查、解释异常……（演示环境，基于票池与台账数据作答）">
              <button class="btn btn-primary" id="as-send">${A().ic('send', 14)}发送</button>
            </div>
          </div>

          <div class="chat-rail">
            <div class="card">
              <div class="card-h"><h3>${A().ic('shield-check', 15)}能力边界</h3></div>
              <div class="card-b" style="font-size:12.5px">
                <ul class="timeline">
                  <li><span class="tl-dot done"></span><div class="tl-t">发票小助手承担</div><div class="tl-d">材料收集、要素预填、匹配建议、进度 / 合规问答、审核摘要、异常解释、承诺日期登记、周报草稿</div></li>
                  <li><span class="tl-dot cur"></span><div class="tl-t">规则引擎 / 票池中台</div><div class="tl-d">验真验签、查重防重、在途占用锁定、状态跟踪、ERP 回写 —— 助手不绕过规则引擎</div></li>
                  <li><span class="tl-dot"></span><div class="tl-t">人工确认</div><div class="tl-d">提交、审核通过、回写确认等关键动作必须人工确认或既定规则自动放行</div></li>
                </ul>
                <div class="banner banner-ai" style="margin-top:12px;margin-bottom:0">${A().ic('history', 16)}<div>会话、建议与主动触达（临期 / 逾期催办、到票认领提醒）全程写入审计日志；承诺回票日期登记留痕，<b>不自动核销</b>。</div></div>
              </div>
            </div>
            <div class="card">
              <div class="card-h"><h3>${A().ic('list-checks', 15)}场景清单</h3><span class="h-note">点击体验 · 规划一次性纳入</span></div>
              <div class="card-b" style="padding-top:6px">
                ${DB.scnGroups.map(g => `
                  <div class="scn-group">
                    <h5>${g.role}</h5>
                    <div class="chipset">${g.items.map(i => `<button class="chip scn-chip" data-q="${A().esc(i)}">${i}</button>`).join('')}</div>
                  </div>`).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>`;

    const bodyEl = document.getElementById('as-body');
    const input = document.getElementById('as-in');

    function msgNode(m) {
      if (m.typing) return `<div class="msg ai"><div class="m-bubble typing"><i></i><i></i><i></i></div></div>`;
      const who = m.from === 'me' ? `${A().esc(st.channel === 'wx' ? '经办人 · 张三（企微）' : '经办人 · 张三')}` : `发票小助手`;
      return `<div class="msg ${m.from === 'me' ? 'me' : 'ai'}">
        <span class="m-meta">${who} · ${m.time || ''}</span>
        <div class="m-bubble">${A().esc(m.txt)}</div>
        ${m.attach ? `<span class="m-attach">${A().ic('paperclip', 12)}${A().esc(m.attach)}</span>` : ''}
        ${m.basis ? `<div class="m-basis">${A().ic('link-2', 11)} ${A().esc(m.basis)}</div>` : ''}
      </div>`;
    }
    function renderMsgs() {
      bodyEl.innerHTML = st.msgs.map(msgNode).join('');
      bodyEl.scrollTop = bodyEl.scrollHeight;
    }
    function nowT() { return new Date().toTimeString().slice(0, 5); }

    async function send(text, fromMe = true) {
      if (st.busy) return;
      const t = (text || input.value).trim();
      if (!t) return;
      if (fromMe) { st.msgs.push({ from: 'me', txt: t, time: nowT() }); input.value = ''; }
      renderMsgs();
      st.busy = true;
      st.msgs.push({ typing: true });
      renderMsgs();
      const reply = (await API.sendAssistantMsg(t)).data.reply;
      st.msgs.pop();
      st.msgs.push({ from: 'ai', txt: reply, time: nowT() });
      st.busy = false;
      renderMsgs();
    }

    document.getElementById('as-send').addEventListener('click', () => send());
    input.addEventListener('keydown', e => { if (e.key === 'Enter') send(); });
    document.querySelectorAll('#as-ch button').forEach(b => b.addEventListener('click', () => {
      st.channel = b.dataset.v;
      document.querySelectorAll('#as-ch button').forEach(x => x.classList.toggle('on', x === b));
      renderMsgs();
      A().toast(`已切换通道：${b.dataset.v === 'wx' ? '企业微信机器人' : '控制台内嵌助手'}（双通道互通，会话留痕）`, 'ok');
    }));
    document.querySelectorAll('#as-chips .chip').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.t === 'draft') {
        S().p4Draft = true;
        S().lastDraftNote = '来自「发票小助手」的提单草稿：业务单 YF-2026-0317（甲科技 · ¥12,000）与发票 2431 2000 0001 2345 6789 已预填匹配，请核对后提交。';
        A().navigate('submit');
        A().toast('草稿已带到「员工提单配票」，请核对后提交', 'ok');
        return;
      }
      send(b.dataset.q);
    }));
    document.querySelectorAll('.chat-rail .scn-chip').forEach(b => b.addEventListener('click', () => send(b.dataset.q)));

    renderMsgs();
  };
})();
