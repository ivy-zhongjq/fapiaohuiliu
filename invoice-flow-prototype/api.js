/* api.js —— 接口 stub（全部 TODO: replace 为真实后端调用）
   同时初始化 window.Views 容器，供 views-a / views-b 挂载视图 */
window.Views = window.Views || {};

window.API = (function () {
  var DB = window.DB;

  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms == null ? 280 : ms); }); }

  return {
    /* 工作台聚合数据 */
    fetchDashboard: function () {
      // TODO: replace
      return delay().then(function () {
        return { kpis: DB.kpis, aging: DB.aging, reflux: DB.reflux, todos: DB.todos, alerts: DB.alerts.slice(0, 4) };
      });
    },

    /* 统一发票池 */
    fetchInvoices: function () {
      // TODO: replace
      return delay().then(function () { return DB.invoices.slice(); });
    },

    /* 交票台账 */
    fetchLedger: function () {
      // TODO: replace
      return delay().then(function () { return DB.ledger.slice(); });
    },

    /* 提单提交：返回回执单号与审批链 */
    submitTicket: function (payload) {
      // TODO: replace
      return delay(620).then(function () {
        var seq = 348 + Math.floor(Math.random() * 40);
        return {
          ok: true,
          ticket: 'SP-2026-12-' + ('0000' + seq).slice(-4),
          node: '应付会计（李婧）→ 财务经理（张敏）',
          eta: '预计 1 个工作日内完成审核',
          invNo: payload && payload.invNo || '',
          amount: payload && payload.amount || 0
        };
      });
    },

    /* 审批通过并回写 ERP：返回凭证号回执 */
    approveAndWriteback: function (reviewId) {
      // TODO: replace
      return delay(760).then(function () {
        return {
          ok: true,
          voucher: 'PZ-20261219-0088',
          erp: '金蝶云星空回执成功',
          lines: [
            { k: '凭证号', v: 'PZ-20261219-0088' },
            { k: '回写状态', v: '成功（应付模块）' },
            { k: '台账联动', v: '发票状态 → 已入账' }
          ]
        };
      });
    },

    /* 确认核销 */
    confirmMatch: function (matchId) {
      // TODO: replace
      return delay(560).then(function () {
        return { ok: true, voucher: 'PZ-20261219-00' + (90 + Math.floor(Math.random() * 9)), msg: '核销完成，凭证已回写 ERP' };
      });
    },

    /* 保存规则（含留痕） */
    saveRules: function (rules) {
      // TODO: replace
      return delay(480).then(function () {
        return { ok: true, logAt: '2026-12-19 14:32', operator: '张敏（财务经理）' };
      });
    },

    /* 助手消息 */
    sendAssistantMsg: function (text) {
      // TODO: replace
      return delay(300).then(function () { return { ok: true }; });
    },

    /* 助手回复（按关键词返回演示文案） */
    assistantReply: function (text) {
      // TODO: replace
      return delay(900).then(function () {
        var t = (text || '').toLowerCase();
        if (/回流|缺口|目标/.test(t)) {
          return '本月回流率 86.4%，低于目标 3.6pct。\n缺口集中在：\n· 迅达电子 22.4 万（12-20 到期，已提醒）；\n· 蓝鲸广告 8.8 万（验真异常卡在异常池）。\n处理建议：异常票转人工核验，迅达票按催收节奏跟踪。';
        }
        if (/到期|明天|临期/.test(t)) {
          return '明天到期：迅达电子 12 月账期 224,000 元（2 张发票）。\n系统已于 12-16 通过企业微信提醒采购对接人，台账可一键催收。';
        }
        if (/审批|待审/.test(t)) {
          return '当前待审批 3 单，合计 180,200 元：\n· SP-2026-12-0342 采购付款 52,000（中科慧联）\n· SP-2026-12-0345 报销 8,200（行政部）\n· SP-2026-12-0347 预付核销 120,000（分次 · 第 3/3 次）\n可在财务审核台批量处理。';
        }
        if (/差异|核销/.test(t)) {
          return '当前 2 笔差异共 4,000 元：\n· 蓝鲸广告 PRE-2026-0195：发票 8.8 万 vs 预付 9.2 万，差 4,000（合同保证金未开票）；\n· 捷诚物流 ST-2026-11：金额一致但缺运输签收单，需补挂。\n均超过 3,000 元容差或资料不齐，需人工确认。';
        }
        if (/起草|提单|预填/.test(t)) {
          return '已按最近验真通过的发票预填提单：\n· 迅达电子 INV-2026-0341 · 128,000 元（12-28 到期）\n已跳转提单工作台，请确认业务信息后提交。';
        }
        if (/风险|周报/.test(t)) {
          return '【风险周报草稿 · 2026-12-19】\n1. 回流率 86.4%，低于目标 3.6pct，预计月末 89%；\n2. 逾期 14 张 / 32.5 万，捷诚物流逾期 26 天需管理层决策；\n3. 异常票 1 张（蓝鲸 8.8 万）待人工核验；\n4. 核销差异 2 笔共 4,000 元待确认。\n——草稿由发票小助手生成，可在预警与配置中查看留痕。';
        }
        return '收到。演示环境下我先按规则库回复：发票相关操作请走「统一发票池 / 提单工作台」，台账与催收请走「预付催收台账」。也可以点下方场景按钮让我代劳。';
      });
    }
  };
})();
