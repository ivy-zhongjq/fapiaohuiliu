/* views-a.js · P1 财务看板 / P2 统一发票池 / P3 预付催收台账 / P4 员工提单配票 */
window.Views = window.Views || {};
(function () {
  /* 求值时捕获全局引用到闭包，运行期不依赖全局对象（对异常沙箱环境免疫） */
  const Views = window.Views;
  const DB = window.DB;
  const API = window.API;
  const A = () => window.App || document.documentElement.__app;
  const S = () => A().state;

  /* ============ P1 财务工作台看板 ============ */
  Views.dashboard = async function (root) {
    root.innerHTML = A().skeletonPage();
    await API.fetchDashboard();
    const D = DB, k = D.kpis, r = D.reflux;
    const maxAmt = Math.max(...D.aging.map(x => x.amount));

    const agingBars = D.aging.map((x, i) => `
      <div class="bar-row">
        <span class="bar-lbl">${x.bucket}</span>
        <div class="bar-track"><div class="bar-fill ${i === 1 ? 'w2' : i === 2 ? 'w3' : ''}" style="width:${Math.round(x.amount / maxAmt * 100)}%"></div></div>
        <span class="bar-val"><b>${x.count}</b> 笔 · ¥${(x.amount / 10000).toFixed(1)}万</span>
      </div>`).join('');

    const donutC = 2 * Math.PI * 46;
    const trendPts = r.trend.map((v, i) => `${8 + i * (284 / (r.trend.length - 1))},${44 - (v - 84) * 6}`).join(' ');

    const todoRows = D.todos.map((t, i) => `
      <tr>
        <td><span class="tag ${t.tag}">${t.tagTxt}</span></td>
        <td><span class="mono">${t.doc}</span><span class="sub">${t.desc}</span></td>
        <td class="amt">${A().money(t.amount)}</td>
        <td>${t.owner}</td>
        <td class="num">${t.due}</td>
        <td><div class="ops"><button class="btn btn-outline btn-sm" data-jump="${t.jump}" data-focus="${i}">${t.act} ${A().ic('chevron-right', 12)}</button></div></td>
      </tr>`).join('');

    root.innerHTML = `
      <div class="view">
        <div class="grid g-kpi">
          ${A().kpiCard('layout-dashboard', k.pendingPrepay.label, k.pendingPrepay.count + ' <small>' + k.pendingPrepay.unit + '</small>', '较上月 +9 笔', 'ledger')}
          ${A().kpiCard('banknote', k.overdueAmount.label, '¥' + (k.overdueAmount.amount / 10000).toFixed(1) + ' <small>万</small>', '其中 90 天以上 ¥16.6 万', 'ledger')}
          ${A().kpiCard('inbox', k.transitInvoices.label, k.transitInvoices.count + ' <small>' + k.transitInvoices.unit + '</small>', '今日新增到票 12 张', 'pool')}
          ${A().kpiCard('alert-triangle', k.abnormalInvoices.label, k.abnormalInvoices.count + ' <small>' + k.abnormalInvoices.unit + '</small>', '红冲 1 · 走逃 1 · 待复验 1', 'alert')}
        </div>

        <div class="grid g-2a" style="margin-top:16px">
          <div class="card">
            <div class="card-h"><h3>${A().ic('list-checks', 15)}待办事项</h3><span class="h-note">点击右上角「生成风险周报草稿」可汇总本周风险</span></div>
            <div class="card-b flush"><div class="table-wrap"><table class="tbl">
              <thead><tr><th>类型</th><th>单据 / 发票</th><th class="r">金额</th><th>责任人</th><th>时限</th><th class="r">操作</th></tr></thead>
              <tbody>${todoRows}</tbody>
            </table></div></div>
          </div>
          <div class="card">
            <div class="card-h"><h3>${A().ic('trending-up', 15)}本月发票回流率</h3><span class="h-note">已回流 / 应回流（单据口径）</span></div>
            <div class="card-b">
              <div class="donut-wrap">
                <div class="donut">
                  <svg class="donut-c" width="120" height="120">
                    <circle cx="60" cy="60" r="46" fill="none" stroke="var(--inset)" stroke-width="12"/>
                    <circle cx="60" cy="60" r="46" fill="none" stroke="var(--primary)" stroke-width="12" stroke-linecap="round"
                      stroke-dasharray="${(donutC * r.rate / 100).toFixed(1)} ${donutC.toFixed(1)}"/>
                  </svg>
                  <div class="donut-txt"><b>${r.rate}%</b><span>环比 +${r.delta}pp</span></div>
                </div>
                <ul class="donut-legend">
                  <li><span class="dot" style="background:var(--primary)"></span>已回流 1,024 张</li>
                  <li><span class="dot" style="background:var(--inset)"></span>待归集 89 张</li>
                  <li style="color:var(--text-sub)">服务商接口到票 · 小时级轮询</li>
                </ul>
              </div>
              <div class="mini-trend">
                <svg viewBox="0 0 300 52" preserveAspectRatio="none">
                  <polyline points="${trendPts}" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round"/>
                  ${r.trend.map((v, i) => `<circle cx="${8 + i * (284 / (r.trend.length - 1))}" cy="${44 - (v - 84) * 6}" r="2.6" fill="var(--primary)"/>`).join('')}
                </svg>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-sub)">${r.weeks.map(w => `<span>${w}</span>`).join('')}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid g-2b" style="margin-top:16px">
          <div class="card">
            <div class="card-h"><h3>${A().ic('clock', 15)}预付挂账账龄分布</h3><span class="h-note">合计 128 笔 · ¥86.4 万</span></div>
            <div class="card-b">${agingBars}</div>
          </div>
          <div class="card">
            <div class="card-h"><h3>${A().ic('shield-alert', 15)}异常与预警</h3><button class="btn btn-ghost btn-sm" data-jump="alert">全部预警 ${A().ic('chevron-right', 12)}</button></div>
            <div class="card-b flush">
              ${D.alerts.slice(0, 4).map(a => `
                <div class="alert-row">
                  <div class="alert-ic ${a.icon}">${A().ic(a.icon === 'red' ? 'alert-triangle' : a.icon === 'amber' ? 'clock' : 'circle-alert', 16)}</div>
                  <div class="alert-main"><div class="l1"><span class="tag ${a.icon === 'red' ? 'tag-danger' : 'tag-partner'}">${a.kind}</span>${A().esc(a.title)}</div><div class="l2">${A().esc(a.desc)}</div></div>
                  <div class="alert-act"><button class="btn btn-outline btn-sm" data-jump="alert">处理</button></div>
                </div>`).join('')}
            </div>
          </div>
        </div>
      </div>`;

    root.querySelectorAll('[data-jump]').forEach(el => {
      el.addEventListener('click', () => {
        const i = el.dataset.focus;
        if (i !== undefined) S().todoFocus = i;
        A().navigate(el.dataset.jump);
      });
    });
  };

  /* ============ P2 统一发票池 ============ */
  Views.pool = async function (root) {
    if (!S().pool) S().pool = { status: 'all', dup: 'all', q: '', demo: 'data' };
    const st = S().pool;
    root.innerHTML = A().skeletonPage();
    await API.fetchInvoices({});

    const stateChips = [['all', '全部'], ['pending', '待验真'], ['ok', '正常'], ['locked', '已入账'], ['abnormal', '异常']];
    const dupChips = [['all', '全部'], ['unique', '唯一'], ['occ', '占用 / 分次']];
    const machine = [
      { t: '待归集', s: '' }, { t: '已归集 · 待验真', s: '' }, { t: '验真通过 · 待配单', s: '' },
      { t: '已配单 · 流程在途', s: 'done' }, { t: '已入账 / 已核销（锁定）', s: 'done' },
      { t: '验真异常（挂起）', s: 'bad' }, { t: '重复占用（拦截）', s: 'bad' }, { t: '红冲 / 作废（预警）', s: 'bad' },
    ];

    root.innerHTML = `
      <div class="view">
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="chipset" id="pool-status">${stateChips.map(([v, t]) => `<button class="chip ${st.status === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
            <div class="chipset" id="pool-dup">${dupChips.map(([v, t]) => `<button class="chip ${st.dup === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
            <div class="search">${A().ic('search', 14)}<input id="pool-q" placeholder="发票号码 / 销方名称 / 开票日期" value="${A().esc(st.q)}"></div>
          </div>
          <div class="demo-switch"><span class="lbl">演示列表状态</span>
            <div class="mini-chipset" id="pool-demo">${[['data', '数据'], ['empty', '空'], ['loading', '加载'], ['error', '异常']].map(([v, t]) => `<button class="${st.demo === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
          </div>
        </div>

        <div class="flowline" style="margin-bottom:16px">
          <span style="font-size:12px;color:var(--text-sub);font-weight:600;margin-right:4px">发票状态机</span>
          ${machine.map((m, i) => `<span class="fl-node ${m.s}">${m.t}</span>${i < machine.length - 1 ? '<span class="fl-arrow">→</span>' : ''}`).join('')}
        </div>

        <div class="card">
          <div class="card-h"><h3>${A().ic('receipt-text', 15)}全公司统一发票底账</h3><span class="h-note" id="pool-count"></span></div>
          <div class="card-b flush" id="pool-list"></div>
        </div>
      </div>`;

    const bindChips = (id, key) => {
      document.getElementById(id).querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => {
          st[key] = b.dataset.v;
          document.getElementById(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
          renderList();
        });
      });
    };
    bindChips('pool-status', 'status');
    bindChips('pool-dup', 'dup');
    document.getElementById('pool-q').addEventListener('input', (e) => { st.q = e.target.value; renderList(); });
    document.getElementById('pool-demo').querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        st.demo = b.dataset.v;
        document.getElementById('pool-demo').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        renderList();
      });
    });

    const VERIFY_TAG = { '通过': ['tag-info', 'circle-check'], '待验真': ['tag-partner', 'clock'], '红冲': ['tag-danger', 'circle-x'], '走逃异常': ['tag-danger', 'alert-triangle'] };
    const DUP_TAG = (txt) => txt === '唯一' ? ['tag-info', 'shield-check'] : (txt.indexOf('占用') > -1 ? ['tag-danger', 'ban'] : ['tag-warn', 'link-2']);

    async function renderList() {
      const box = document.getElementById('pool-list');
      if (st.demo === 'loading') { box.innerHTML = A().skeletonRows(6); return; }
      if (st.demo === 'error') {
        box.innerHTML = `<div class="state-box"><div class="state-ic">${A().ic('circle-alert', 22)}</div>
          <h4>发票池服务暂时不可用</h4><p>与服务商接口连接超时，已保留最近一次快照；可点击重试，不影响本地留痕数据。</p>
          <button class="btn btn-outline" id="pool-retry">${A().ic('refresh-cw', 14)}重试</button></div>`;
        document.getElementById('pool-retry').addEventListener('click', () => { st.demo = 'data'; renderList(); });
        return;
      }

      await API.fetchInvoices({ status: st.status, dup: st.dup, q: st.q });
      let rows = DB.invoices.filter(v => {
        if (st.status === 'pending' && v.stateKey !== 'pending') return false;
        if (st.status === 'locked' && v.stateKey !== 'locked') return false;
        if (st.status === 'abnormal' && v.stateKey !== 'abnormal') return false;
        if (st.status === 'ok' && !['ready', 'transit', 'partial'].includes(v.stateKey)) return false;
        if (st.dup === 'unique' && v.dup !== '唯一') return false;
        if (st.dup === 'occ' && v.dup === '唯一') return false;
        if (st.q && !(v.no + v.seller + v.date).replace(/\s/g, '').includes(st.q.replace(/\s/g, ''))) return false;
        return true;
      });
      if (st.demo === 'empty') rows = [];
      document.getElementById('pool-count').textContent = `共 ${rows.length} 张 · 查重范围：历史已入账 + 在途全量`;

      if (!rows.length) {
        box.innerHTML = `<div class="state-box"><div class="state-ic">${A().ic('inbox', 22)}</div>
          <h4>未找到匹配发票</h4><p>当前筛选条件下无发票。可清空筛选，或前往采集入口：服务商接口自动归集、员工上传 / 扫码 / 邮箱解析。</p>
          <div style="display:flex;gap:8px">
            <button class="btn btn-outline" id="pool-clear">清空筛选</button>
            <button class="btn btn-outline" id="pool-manual">${A().ic('file-text', 14)}手工录入发票</button>
          </div></div>`;
        document.getElementById('pool-clear').addEventListener('click', () => { Object.assign(st, { status: 'all', dup: 'all', q: '' }); Views.pool(document.getElementById('view-root')); });
        document.getElementById('pool-manual').addEventListener('click', () => A().toast('演示：打开手工录入（纸质票扫描 OCR / 非标票种录入）', 'ok'));
        return;
      }

      box.innerHTML = `<div class="table-wrap"><table class="tbl">
        <thead><tr><th>发票号码</th><th>销方</th><th class="r">价税合计</th><th>开票日期</th><th>验真</th><th>查重 / 占用</th><th>关联业务单</th><th class="r">操作</th></tr></thead>
        <tbody>${rows.map(v => {
        const [vk, vi] = VERIFY_TAG[v.verify] || ['tag-gray', 'circle-alert'];
        const [dk, di] = DUP_TAG(v.dup);
        const bizTag = v.bizState === '已核销' ? 'tag-primary' : v.bizState === '部分核销' ? 'tag-warn' : v.bizState ? 'tag-gray' : 'tag-gray';
        return `<tr data-inv="${v.id}">
            <td class="mono">${v.no}<span class="sub">${v.type}</span></td>
            <td class="ellipsis">${A().esc(v.seller)}</td>
            <td class="amt">${A().money(v.amount)}</td>
            <td class="num">${v.date}</td>
            <td><span class="tag ${vk}">${A().ic(vi, 12)}${v.verify}</span></td>
            <td><span class="tag ${dk}">${A().ic(di, 12)}${A().esc(v.dup)}</span></td>
            <td>${v.biz !== '—' ? `<span class="mono">${v.biz}</span><span class="tag ${bizTag}" style="margin-left:6px">${v.bizState || '待配单'}</span>` : '<span style="color:var(--text-sub)">—</span>'}</td>
            <td><div class="ops">
              <button class="btn btn-outline btn-sm" data-op="preview">预览原件</button>
              ${v.stateKey === 'abnormal' ? '<button class="btn btn-danger btn-sm" data-op="handle">异常处理</button>' : ''}
              ${v.stateKey === 'pending' ? '<button class="btn btn-outline btn-sm" data-op="reverify">重新验真</button>' : ''}
            </div></td></tr>`;
      }).join('')}</tbody></table></div>`;

      box.querySelectorAll('tr[data-inv]').forEach(tr => {
        const inv = DB.invoices.find(x => x.id === tr.dataset.inv);
        tr.querySelector('[data-op="preview"]').addEventListener('click', () => invoiceDetail(inv));
        const hd = tr.querySelector('[data-op="handle"]');
        if (hd) hd.addEventListener('click', () => abnormalHandle(inv));
        const rv = tr.querySelector('[data-op="reverify"]');
        if (rv) rv.addEventListener('click', async () => {
          rv.textContent = '验真中…';
          await new Promise(r => setTimeout(r, 800));
          inv.verify = '通过'; inv.status = '验真通过 · 待配单'; inv.stateKey = 'ready';
          A().toast('验真完成：通过（官方查验渠道，留痕）', 'ok'); renderList();
        });
      });
    }

    function invoiceDetail(inv) {
      A().modal({
        wide: true, title: `发票原件预览 · ${inv.no}`, icon: 'eye',
        body: `
          <div class="inv-sheet">
            <div class="inv-sheet-h"><b>电子发票（普通发票 / 专用发票）</b><span>发票监制章 · 数字签名验签通过</span></div>
            <div class="inv-sheet-b">
              <div class="inv-line"><span>购买方</span><b>${DB.COMPANY.name}　${DB.COMPANY.tax}</b></div>
              <div class="inv-line"><span>销售方</span><b>${A().esc(inv.seller)}　${A().esc(inv.sellerTax)}</b></div>
              <div class="inv-line"><span>开票日期</span><b class="num">${inv.date}</b></div>
              <div class="inv-amt-row">
                <div class="inv-amt-cell"><span>不含税金额</span><b>¥${inv.net.toFixed(2)}</b></div>
                <div class="inv-amt-cell"><span>税额</span><b>¥${inv.tax.toFixed(2)}</b></div>
                <div class="inv-amt-cell"><span>价税合计</span><b>¥${inv.amount.toFixed(2)}</b></div>
              </div>
            </div>
          </div>
          <div style="margin-top:14px">
            <div style="font-size:12.5px;color:var(--text-sub);margin-bottom:6px">XML 元数据（财政部电子凭证会计数据标准）</div>
            <div class="xml-kv">${DB.invoiceMeta(inv).map(([a, b]) => `<div><span>${a}</span><b>${A().esc(b)}</b></div>`).join('')}</div>
          </div>
          <div style="margin-top:14px">
            <div style="font-size:12.5px;color:var(--text-sub);margin-bottom:8px">采集与校验留痕</div>
            <ul class="timeline">
              <li><span class="tl-dot done"></span><div class="tl-t">归集入池 · ${inv.channel}</div><div class="tl-d">原始区留存来源与时间，原件 + 元数据分离存储</div></li>
              <li><span class="tl-dot ${inv.verify === '通过' ? 'done' : inv.verify === '待验真' ? 'cur' : 'bad'}"></span><div class="tl-t">验真 / 验签 · ${inv.verify}</div><div class="tl-d">官方查验渠道 · 签名与监制章校验 · 异常票不放行</div></li>
              <li><span class="tl-dot ${inv.dup === '唯一' ? 'done' : 'bad'}"></span><div class="tl-t">查重 · ${A().esc(inv.dup)}</div><div class="tl-d">历史已入账 + 在途全量比对，唯一主键约束</div></li>
              <li><span class="tl-dot ${inv.biz !== '—' ? 'done' : ''}"></span><div class="tl-t">关联业务单 · ${A().esc(inv.biz)}</div><div class="tl-d">${inv.biz !== '—' ? '票单关系建立，当前：' + inv.status : '待配单：可在员工提单配票或人工挂接'}</div></li>
            </ul>
          </div>`,
        footer: `<button class="btn btn-outline" id="inv-dl">${A().ic('download', 14)}下载原件（OFD/XML）</button><button class="btn btn-primary" data-close>关闭</button>`,
      });
      document.querySelector('.modal #inv-dl').addEventListener('click', () => A().toast('演示：下载原件（本地存储 + 异机存储，保存 ≥10 年）', 'ok'));
    }

    function abnormalHandle(inv) {
      A().modal({
        title: '异常发票处置', icon: 'alert-triangle',
        body: `
          <div class="banner banner-danger">${A().ic('alert-triangle', 16)}<div><b>${inv.verify}</b> · 发票 ${inv.no}（${A().esc(inv.seller)} · ${A().money(inv.amount)}）</div></div>
          <ul class="timeline">
            <li><span class="tl-dot bad"></span><div class="tl-t">${inv.verify === '红冲' ? '票面红冲：开票方已开具红字发票' : '销方走逃：列入经营异常名录'}</div><div class="tl-d">状态由服务商接口周期复查自动同步，系统已预警</div></li>
            <li><span class="tl-dot"></span><div class="tl-t">处置建议</div><div class="tl-d">${inv.verify === '红冲' ? '未关联业务单，无需冲回凭证；生成红字处理待办并通知相关经办人' : '暂缓付款；评估进项转出；转入异常处置待办由应付会计跟进'}</div></li>
            <li><span class="tl-dot"></span><div class="tl-t">留痕</div><div class="tl-d">处置动作与责任人写入审计日志</div></li>
          </ul>`,
        footer: `<button class="btn btn-outline" data-close>取消</button><button class="btn btn-primary" id="abn-ok">${A().ic('zap', 14)}生成处置待办</button>`,
        onMount: (m) => m.querySelector('#abn-ok').addEventListener('click', () => { A().closeModal(); A().toast('已生成异常处置待办，并通知应付会计（留痕）', 'ok'); }),
      });
    }

    renderList();
  };

  /* ============ P3 预付催收台账 ============ */
  Views.ledger = async function (root) {
    if (!S().ledger) S().ledger = { aging: 'all', q: '', demo: 'data' };
    const st = S().ledger;
    root.innerHTML = A().skeletonPage();
    await API.fetchLedger();

    const chips = [['all', '全部'], ['soon', '临期'], ['over', '逾期'], ['long', '长期挂账（>30 天）']];
    root.innerHTML = `
      <div class="view">
        <div class="banner banner-warn">${A().ic('circle-alert', 16)}<div>本期不设置「冻结新借款 / 预付」管控动作（口径确认 2026-12-19）；逾期处置以<b>分级催办与升级通知</b>为主，交票期限与升级级数在「预警与配置」后台可配置。</div></div>
        <div class="toolbar">
          <div class="toolbar-left">
            <div class="chipset" id="lg-aging">${chips.map(([v, t]) => `<button class="chip ${st.aging === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
            <div class="search">${A().ic('search', 14)}<input id="lg-q" placeholder="业务单号 / 供应商 / 责任人 / 部门" value="${A().esc(st.q)}"></div>
          </div>
          <div class="demo-switch"><span class="lbl">演示列表状态</span>
            <div class="mini-chipset" id="lg-demo">${[['data', '数据'], ['empty', '空'], ['loading', '加载'], ['error', '异常']].map(([v, t]) => `<button class="${st.demo === v ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-h"><h3>${A().ic('bell', 15)}预付款催收台账</h3><span class="h-note">逾期挂账 ¥86.4 万 · 本周已催办 9 次 · 承诺回票 5 笔</span></div>
          <div class="card-b flush" id="lg-list"></div>
        </div>
      </div>`;

    document.getElementById('lg-aging').querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        st.aging = b.dataset.v;
        document.getElementById('lg-aging').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        renderList();
      });
    });
    document.getElementById('lg-q').addEventListener('input', e => { st.q = e.target.value; renderList(); });
    document.getElementById('lg-demo').querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        st.demo = b.dataset.v;
        document.getElementById('lg-demo').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        renderList();
      });
    });

    const agingKind = (r) => r.agingTxt.indexOf('长期') > -1 ? 'long' : r.agingTxt.indexOf('逾期') > -1 ? 'over' : r.agingTxt.indexOf('临期') > -1 ? 'soon' : r.agingTxt.indexOf('已核销') > -1 ? 'done' : 'none';

    async function renderList() {
      const box = document.getElementById('lg-list');
      if (st.demo === 'loading') { box.innerHTML = A().skeletonRows(6); return; }
      if (st.demo === 'error') {
        box.innerHTML = `<div class="state-box"><div class="state-ic">${A().ic('circle-alert', 22)}</div>
          <h4>台账数据加载失败</h4><p>与业务单同步服务（ERP / SRM）连接超时，请重试；催办与承诺记录已本地留存。</p>
          <button class="btn btn-outline" id="lg-retry">${A().ic('refresh-cw', 14)}重试</button></div>`;
        document.getElementById('lg-retry').addEventListener('click', () => { st.demo = 'data'; renderList(); });
        return;
      }
      await API.fetchLedger();
      const rows = DB.ledger.filter(r => {
        const kind = agingKind(r);
        if (st.aging === 'soon' && kind !== 'soon') return false;
        if (st.aging === 'over' && !['over', 'long'].includes(kind)) return false;
        if (st.aging === 'long' && kind !== 'long') return false;
        if (st.q && !(r.no + r.supplier + r.owner + r.dept + r.purpose).includes(st.q.trim())) return false;
        return true;
      });
      const list = st.demo === 'empty' ? [] : rows;
      if (!list.length) {
        box.innerHTML = `<div class="state-box"><div class="state-ic">${A().ic('inbox', 22)}</div><h4>暂无待催收预付单</h4><p>当前筛选条件下无挂账记录；「付款即生成待收票业务单」，新预付单付款后会自动进入台账。</p>
          <button class="btn btn-outline" id="lg-clear">清空筛选</button></div>`;
        document.getElementById('lg-clear').addEventListener('click', () => { Object.assign(st, { aging: 'all', q: '' }); Views.ledger(document.getElementById('view-root')); });
        return;
      }
      box.innerHTML = `<div class="table-wrap"><table class="tbl">
        <thead><tr><th>业务单号</th><th>供应商 / 事由</th><th class="r">预付金额</th><th>付款日期</th><th>应交票期限</th><th>账龄</th><th>催办状态</th><th class="r">操作</th></tr></thead>
        <tbody>${list.map(r => `
          <tr data-row="${r.id}">
            <td class="mono">${r.no}<span class="sub">${r.owner} · ${r.dept}</span></td>
            <td class="ellipsis">${A().esc(r.supplier)}<span class="sub">${A().esc(r.purpose)}</span></td>
            <td class="amt">${A().money(r.amount)}</td>
            <td class="num">${r.paidDate}</td>
            <td class="num">${r.dueDate}</td>
            <td><span class="tag ${r.agingTag}">${r.agingTxt}</span>${r.partial ? `<span class="sub" style="color:var(--warn)">${A().esc(r.partial)}</span>` : ''}${r.settled ? `<span class="sub">${A().esc(r.settled)}</span>` : ''}</td>
            <td>${A().esc(r.dunning)}</td>
            <td><div class="ops">
              <button class="btn btn-outline btn-sm" data-op="detail">详情</button>
              ${r.act === 'dun' ? '<button class="btn btn-primary btn-sm" data-op="dun">催办</button>' : ''}
              ${r.act === 'upgrade' ? '<button class="btn btn-danger btn-sm" data-op="upgrade">升级催办</button>' : ''}
            </div></td>
          </tr>`).join('')}</tbody></table></div>`;

      box.querySelectorAll('tr[data-row]').forEach(tr => {
        const r = DB.ledger.find(x => x.id === tr.dataset.row);
        tr.querySelector('[data-op="detail"]').addEventListener('click', () => rowDetail(r));
        const dun = tr.querySelector('[data-op="dun"]');
        if (dun) dun.addEventListener('click', () => dunModal(r));
        const up = tr.querySelector('[data-op="upgrade"]');
        if (up) up.addEventListener('click', () => upgradeModal(r));
      });
    }

    function dunModal(r) {
      A().modal({
        title: `发起催办 · ${r.no}`, icon: 'bell',
        body: `
          <div class="form-grid">
            <div class="form-item"><label>催办对象</label>
              <select class="input" id="dun-target"><option>经办人 · ${A().esc(r.owner)}</option><option>部门负责人 · ${A().esc(r.dept)}</option><option>分管领导</option></select></div>
            <div class="form-item"><label>提醒渠道</label>
              <div style="display:flex;gap:14px;padding-top:6px">
                <label class="check-line"><input type="checkbox" checked>企业微信</label>
                <label class="check-line"><input type="checkbox" checked>站内信</label>
                <label class="check-line"><input type="checkbox">邮件</label>
              </div></div>
            <div class="form-item"><label>承诺回票日期 <em>*</em></label><input class="input" type="date" id="dun-date" value="2026-12-26"></div>
            <div class="form-item"><label>备注</label><input class="input" id="dun-note" placeholder="如：供应商已确认下周开票"></div>
          </div>
          <p class="field-hint" style="margin-top:10px">${A().ic('history', 12)} 应答与承诺回票日期登记留痕；到期未兑现将再次提醒并按级数升级，<b>不会自动核销</b>。</p>`,
        footer: `<button class="btn btn-outline" data-close>取消</button><button class="btn btn-primary" id="dun-ok">发送并登记</button>`,
        onMount: (m) => m.querySelector('#dun-ok').addEventListener('click', () => {
          const date = m.querySelector('#dun-date').value || '2026-12-26';
          r.dunning = `已催办 · 承诺 ${date.slice(5)}`;
          DB.rules.audit.unshift({ t: '12-19 ' + new Date().toTimeString().slice(0, 5), c: `赵敏 · 发起催办 ${r.no}（承诺回票 ${date}，对象：${m.querySelector('#dun-target').value}）` });
          A().closeModal(); A().toast(`催办已发送，承诺回票日期 ${date} 已登记留痕`, 'ok'); renderList();
        }),
      });
    }

    function upgradeModal(r) {
      A().confirm({
        title: '升级催办确认', icon: 'shield-alert', danger: true, okText: '确认升级',
        body: `按当前规则，${r.agingTxt}的 ${r.no}（${A().esc(r.supplier)} · ${A().money(r.amount)}）将<b>升级通知「${r.dunning.indexOf('部门负责人') > -1 ? '分管领导' : r.dept + ' 负责人'}」</b>，通过企业微信 + 邮件推送，并写入催办任务升级记录。`,
        onOk: () => {
          r.dunning = r.dunning.indexOf('部门负责人') > -1 ? '已升级分管领导' : '已升级部门负责人';
          DB.rules.audit.unshift({ t: '12-19 ' + new Date().toTimeString().slice(0, 5), c: `系统 · ${r.no} 逾期升级：${r.dunning}` });
          A().toast('升级通知已发送，升级记录已留痕', 'ok'); renderList();
        },
      });
    }

    function rowDetail(r) {
      const steps = [
        { t: '付款 · 生成待收票业务单', d: `${r.paidDate} 付款 ${A().money(r.amount)}，登记责任人 ${r.owner}，应交票期限 ${r.dueDate}（付款 + 15 天）`, st: 'done' },
        { t: '临期提醒（L1 经办人）', d: r.agingTxt.indexOf('临期') > -1 || r.agingTxt.indexOf('逾期') > -1 ? '到期前 3 天已提醒（企业微信 + 站内信）' : '未到提醒时点', st: r.agingTxt.indexOf('未到期') > -1 ? '' : 'done' },
        { t: '逾期升级（L2 部门负责人 / L3 分管领导）', d: r.dunning, st: r.agingTxt.indexOf('逾期') > -1 ? 'cur' : '' },
        { t: '到票校验 → 复核 → 回写核销', d: r.settled ? `${A().esc(r.settled)}，发票已锁定` : r.partial ? `分次核销中：${A().esc(r.partial)}` : '到票后验真、查重、匹配，复核通过自动回写 ERP', st: r.settled ? 'done' : '' },
      ];
      A().modal({
        wide: true, title: `预付单详情 · ${r.no}`, icon: 'file-text',
        body: `
          <dl class="kv" style="margin-bottom:16px">
            <dt>供应商 / 事由</dt><dd>${A().esc(r.supplier)} · ${A().esc(r.purpose)}</dd>
            <dt>责任人 / 部门</dt><dd>${A().esc(r.owner)} · ${A().esc(r.dept)}</dd>
            <dt>预付金额</dt><dd class="num" style="font-weight:650">${A().money(r.amount)}</dd>
            <dt>账龄状态</dt><dd><span class="tag ${r.agingTag}">${r.agingTxt}</span></dd>
            <dt>ERP 单据号</dt><dd class="mono">PREPAY-${r.no.slice(-4)}（金蝶云星空）</dd>
          </dl>
          <div style="font-size:12.5px;color:var(--text-sub);margin-bottom:8px">流程节点</div>
          <ul class="timeline">${steps.map(s => `<li><span class="tl-dot ${s.st}"></span><div class="tl-t">${s.t}</div><div class="tl-d">${s.d}</div></li>`).join('')}</ul>`,
        footer: `<button class="btn btn-primary" data-close>关闭</button>`,
      });
    }

    renderList();
  };

  /* ============ P4 员工提单配票 ============ */
  Views.submit = async function (root) {
    if (!S().p4) S().p4 = { tab: 'submit', docId: 'YF-2026-0317', invId: null, source: 'wallet', done: null };
    if (S().p4Draft) { S().p4.invId = 'i1'; delete S().p4Draft; }
    const st = S().p4;

    const tabs = [['submit', '我要交票 / 报销'], ['wallet', '我的票夹'], ['progress', '我的单据进度']];
    root.innerHTML = `
      <div class="view">
        <div class="subtabs">${tabs.map(([v, t]) => `<button data-tab="${v}" class="${st.tab === v ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div id="p4-body"></div>
      </div>`;
    root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
      st.tab = b.dataset.tab;
      root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      renderTab();
    }));

    const invById = (id) => DB.invoices.find(x => x.id === id);
    const docById = (id) => DB.bizDocs.find(x => x.id === id);

    function checksFor(docId, invId) {
      const lines = [];
      if (!invId) return { lines, level: 'none' };
      const inv = invById(invId), doc = docById(docId);
      const push = (lv, t) => lines.push({ lv, t });
      if (inv.verify === '通过') push('ok', `验真通过（官方查验渠道 · 留痕）`);
      else if (inv.verify === '待验真') push('warn', '验真排队中（查验限流），复验通过前不放行');
      else push('bad', `验真异常：${inv.verify}`);

      if (inv.id === 'i2') push('bad', '查重拦截：已被报销单 BX-0982 占用（在途），不可重复提交');
      else if (inv.id === 'i8') push('warn', '查重：分次核销中，累计 ¥9,000 / ¥15,000，剩余可用 ¥6,000');
      else push('ok', '查重通过：历史已入账 + 在途全量比对，唯一');

      push('ok', inv.sellerTax === '—' ? '抬头校验：旅客乘车人信息与本单经办人一致' : '抬头校验：购方名称与税号与本公司一致');

      if (doc.supplier) {
        if (inv.seller === doc.supplier) {
          if (docId === 'YF-2026-0317') push('ok', '票单匹配：供应商一致，金额一致（发票 ¥12,000.00 = 预付 ¥12,000.00）');
          else if (docId === 'YF-2026-0333') push('ok', '票单匹配：供应商一致，金额一致（发票 ¥2,300.00 = 预付 ¥2,300.00）');
          else push('warn', `票单金额差异：发票 ${A().money(inv.amount)} 与业务单金额不一致，需财务确认差异处理`);
        } else {
          push('bad', `供应商不一致：销方「${inv.seller}」≠ 业务单供应商「${doc.supplier}」，请更换发票或修改业务单`);
        }
      } else {
        if (inv.id === 'i8') push('bad', '报销类一票一报：该发票已分次核销，不允许再用于报销');
        else push('ok', '报销类：一票一报，提交后该发票将被占用锁定，不可分次');
      }
      const hasBad = lines.some(l => l.lv === 'bad');
      const hasWarn = lines.some(l => l.lv === 'warn');
      const level = hasBad ? 'bad' : hasWarn ? 'warn' : 'ok';
      return { lines, level, inv, doc };
    }

    function renderTab() {
      const body = document.getElementById('p4-body');
      if (st.tab === 'submit') return renderSubmit(body);
      if (st.tab === 'wallet') return renderWallet(body);
      return renderProgress(body);
    }

    function renderSubmit(body) {
      if (st.done) {
        body.innerHTML = `
          <div class="card" style="max-width:680px;margin:0 auto">
            <div class="card-b" style="text-align:center;padding:40px 24px">
              <div class="state-ic" style="background:var(--primary-soft);color:var(--primary);margin:0 auto 14px">${A().ic('circle-check', 26)}</div>
              <h4 style="font-size:16px;color:var(--ink)">票单关系已建立，提交成功</h4>
              <p style="font-size:13px;color:var(--text-sub);margin:8px 0 4px">关系编号 <span class="mono">${st.done.relId}</span> · 业务单 <span class="mono">${st.done.docId}</span> · 发票 ${A().esc(invById(st.done.invId).no)}</p>
              <p style="font-size:12.5px;color:var(--text-sub);max-width:440px;margin:0 auto">发票已置「在途占用锁定」。进入财务复核：通过后自动回写金蝶云星空（核销预付 / 生成凭证），发票转「已核销」锁定。</p>
              <div style="display:flex;gap:10px;justify-content:center;margin-top:18px">
                <button class="btn btn-outline" id="done-progress">${A().ic('trending-up', 14)}查看单据进度</button>
                <button class="btn btn-outline" id="done-again">${A().ic('file-up', 14)}再交一票</button>
              </div>
            </div>
          </div>`;
        body.querySelector('#done-progress').addEventListener('click', () => { st.tab = 'progress'; root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'progress')); renderTab(); });
        body.querySelector('#done-again').addEventListener('click', () => { st.done = null; st.invId = null; renderTab(); });
        return;
      }

      const inv = st.invId ? invById(st.invId) : null;
      const doc = docById(st.docId);
      const ck = checksFor(st.docId, st.invId);
      const banner = ck.level === 'ok'
        ? `<div class="banner banner-ok">${A().ic('circle-check', 16)}<div><b>校验结果：可提交审批。</b>验真通过、查重通过、抬头税号无误、票单匹配一致。</div></div>`
        : ck.level === 'warn'
          ? `<div class="banner banner-warn">${A().ic('alert-triangle', 16)}<div><b>存在待确认项：</b>${ck.lines.filter(l => l.lv === 'warn').map(l => l.t).join('；')}</div></div>`
          : ck.level === 'bad'
            ? `<div class="banner banner-danger">${A().ic('circle-x', 16)}<div><b>已拦截，不可提交：</b>${ck.lines.filter(l => l.lv === 'bad').map(l => l.t).join('；')}</div></div>`
            : '';

      body.innerHTML = `
        ${S().lastDraftNote ? `<div class="banner banner-ai">${A().ic('sparkles', 16)}<div>${S().lastDraftNote}</div></div>` : ''}
        <div class="grid g-2a">
          <div class="stack">
            <div class="card">
              <div class="card-h"><h3>${A().ic('file-text', 15)}第一步 · 选择业务单与要素</h3><span class="h-note">票随业务走：发票必须关联具体业务单</span></div>
              <div class="card-b">
                <div class="form-grid">
                  <div class="form-item full"><label>待收票业务单 / 报销单 <em>*</em></label>
                    <select class="input" id="p4-doc">${DB.bizDocs.map(d => `<option value="${d.id}" ${d.id === st.docId ? 'selected' : ''}>${A().esc(d.label)}</option>`).join('')}</select>
                    <span class="field-hint">预付单由付款动作自动生成并带出责任人 / 期限；「新建报销单」为员工垫付场景</span></div>
                  <div class="form-item"><label>费用类型 <em>*</em></label>
                    <select class="input" id="p4-fee"><option>设备购置</option><option>会议材料费</option><option>运输费</option><option>业务招待费</option><option>差旅费</option></select></div>
                  <div class="form-item"><label>成本中心 <em>*</em></label>
                    <select class="input" id="p4-cc"><option>研发一部</option><option>综合管理部</option><option>供应链部</option><option>市场部</option></select></div>
                </div>
                <div style="margin-top:14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                  <span style="font-size:12.5px;color:var(--text-sub)">取票方式</span>
                  <div class="seg" id="p4-src">
                    <button data-v="wallet" class="${st.source === 'wallet' ? 'on' : ''}">${A().ic('inbox', 13)}从票夹取票</button>
                    <button data-v="upload" class="${st.source === 'upload' ? 'on' : ''}">${A().ic('upload', 13)}上传文件</button>
                    <button data-v="scan" class="${st.source === 'scan' ? 'on' : ''}">${A().ic('scan-line', 13)}扫码开票</button>
                  </div>
                </div>
                ${st.source === 'upload' ? `<div id="p4-drop" style="margin-top:12px;border:1.5px dashed var(--hairline-strong);border-radius:var(--r-ctl);padding:26px;text-align:center;color:var(--text-sub);font-size:12.5px;cursor:pointer">
                  ${A().ic('upload', 20)}<br>点击选择或拖入 PDF / OFD / XML / 图片（解析失败自动转 OCR + 人工补录）</div>` : ''}
                ${st.source === 'scan' ? `<div style="margin-top:12px" class="banner banner-ok">${A().ic('scan-line', 16)}<div>演示：调起「扫码开票」后由开票方扫码交付，取回后自动入票夹并预填。</div></div>` : ''}
              </div>
            </div>

            <div class="card">
              <div class="card-h"><h3>${A().ic('inbox', 15)}第二步 · 从票夹选择发票</h3><span class="h-note">票夹 = 已归集到本人名下的发票（含企微 / 邮箱 / 扫码自动入池）</span></div>
              <div class="card-b">
                <div class="pick-list">
                  ${DB.wallet.map(w => {
        const iv = invById(w.inv);
        const blocked = w.cls === 'blocked';
        return `<div class="pick ${st.invId === w.inv ? 'on' : ''} ${blocked ? 'blocked' : ''}" data-inv="${w.inv}">
                      <span class="pick-radio"></span>
                      <div class="pick-main">
                        <div class="l1"><span class="mono">${iv.no}</span><span class="tag ${iv.verify === '通过' ? 'tag-info' : 'tag-partner'}">${iv.verify}</span>${blocked ? '<span class="tag tag-danger">占用</span>' : ''}</div>
                        <div class="l2">${A().esc(iv.seller)} · ${A().esc(iv.type)} · ${iv.date}${w.note ? ' · ' + A().esc(w.note) : ''}</div>
                      </div>
                      <span class="pick-amt">${A().money(iv.amount)}</span>
                    </div>`;
      }).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="stack">
            <div class="card">
              <div class="card-h"><h3>${A().ic('shield-check', 15)}校验结果</h3><span class="h-note">先控后付 · 校验前置到提单环节</span></div>
              <div class="card-b">
                ${inv ? ck.lines.map(l => `<div class="vline ${l.lv}">${A().ic(l.lv === 'ok' ? 'circle-check' : l.lv === 'warn' ? 'alert-triangle' : 'circle-x', 14)}${l.t}</div>`).join('') : '<div class="vline" style="color:var(--text-sub)">尚未选择发票：请从票夹选择或上传</div>'}
              </div>
            </div>
            <div class="card">
              <div class="card-b">
                ${banner}
                <div style="display:flex;gap:10px;justify-content:flex-end">
                  <button class="btn btn-outline" id="p4-draft" ${!inv ? 'disabled' : ''}>保存草稿</button>
                  <button class="btn btn-primary" id="p4-go" ${ck.level === 'ok' ? '' : 'disabled'}>${A().ic('send', 14)}提交</button>
                </div>
                <p class="field-hint" style="margin-top:10px">提交后发票进入「在途占用锁定」，其他单据不可再选；审核通过自动回写 ERP 并取回凭证号。</p>
              </div>
            </div>
          </div>
        </div>`;

      body.querySelector('#p4-doc').addEventListener('change', e => { st.docId = e.target.value; renderTab(); });
      body.querySelectorAll('#p4-src button').forEach(b => b.addEventListener('click', () => {
        st.source = b.dataset.v;
        if (st.source === 'scan') A().toast('演示：调起扫码开票（企微卡包 / 开票方扫码）', 'ok');
        renderTab();
      }));
      const drop = body.querySelector('#p4-drop');
      if (drop) drop.addEventListener('click', () => A().toast('演示：已接收 1 个文件，进入解析（XML 标准解析 / OCR 兜底）', 'ok'));
      body.querySelectorAll('.pick[data-inv]').forEach(p => p.addEventListener('click', () => {
        if (p.classList.contains('blocked')) { A().toast('该发票已被在途单据占用（查重拦截）', 'warn'); return; }
        st.invId = p.dataset.inv; renderTab();
      }));
      const draftBtn = body.querySelector('#p4-draft');
      if (draftBtn) draftBtn.addEventListener('click', () => A().toast('草稿已保存（本地留存，可稍后继续）', 'ok'));
      const go = body.querySelector('#p4-go');
      if (go) go.addEventListener('click', () => {
        const inv2 = invById(st.invId);
        A().confirm({
          title: '提交确认', icon: 'send',
          body: `将建立票单关系：<b>${st.docId}</b> ⇆ 发票 <b>${inv2.no}</b>（${A().money(inv2.amount)}）。提交后发票在途占用锁定，进入财务复核；审核通过后自动回写金蝶云星空。`,
          onOk: async () => {
            go.disabled = true; go.textContent = '提交中…';
            const res = (await API.submitTicket({ docId: st.docId, invoiceIds: [st.invId] })).data;
            st.done = { ...res, invId: st.invId };
            delete S().lastDraftNote;
            A().toast('提交成功：票单关系已建立，发票在途锁定', 'ok');
            renderTab();
          },
        });
      });
    }

    function renderWallet(body) {
      body.innerHTML = `
        <div class="card">
          <div class="card-h"><h3>${A().ic('inbox', 15)}我的票夹 · ${DB.COMPANY.name}</h3><span class="h-note">含企微机器人 / 邮箱解析 / 扫码 / 服务商归集到本人名下的发票</span></div>
          <div class="card-b flush"><div class="table-wrap"><table class="tbl">
            <thead><tr><th>发票号码</th><th>销方</th><th class="r">价税合计</th><th>开票日期</th><th>占用状态</th><th class="r">操作</th></tr></thead>
            <tbody>${DB.wallet.map(w => {
        const iv = invById(w.inv);
        return `<tr><td class="mono">${iv.no}<span class="sub">${iv.type}</span></td><td>${A().esc(iv.seller)}</td>
            <td class="amt">${A().money(iv.amount)}</td><td class="num">${iv.date}</td>
            <td><span class="tag ${w.cls === 'blocked' ? 'tag-danger' : w.inv === 'i8' ? 'tag-warn' : 'tag-info'}">${A().esc(w.ownTxt)}</span></td>
            <td><div class="ops">${w.cls === 'blocked' ? '<button class="btn btn-outline btn-sm" disabled>占用中</button>' : `<button class="btn btn-primary btn-sm" data-use="${w.inv}">取票配单</button>`}</div></td></tr>`;
      }).join('')}</tbody></table></div></div>
        </div>`;
      body.querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => {
        st.invId = b.dataset.use; st.tab = 'submit';
        root.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === 'submit'));
        renderTab();
      }));
    }

    function renderProgress(body) {
      body.innerHTML = `<div class="stack">${DB.myProgress.map(p => `
        <div class="card">
          <div class="card-h"><h3><span class="mono">${p.no}</span>${A().esc(p.name)}</h3>
            <span style="display:flex;align-items:center;gap:10px"><span class="tag ${p.badge}">${p.badgeTxt}</span><b class="num" style="color:var(--ink)">${A().money(p.amount)}</b></span></div>
          <div class="card-b">
            <div class="steps">${p.steps.map(s => `
              <div class="step ${s.st === 'done' ? 'done' : s.st === 'cur' ? (s.bad ? 'bad cur' : 'cur') : ''}">
                <div class="step-dot">${s.st === 'done' ? A().ic('check', 11) : ''}</div><span>${s.t}<br><span style="color:var(--text-sub);font-weight:400">${s.d}</span></span>
              </div>`).join('')}</div>
          </div>
        </div>`).join('')}</div>`;
    }

    renderTab();
  };
})();
