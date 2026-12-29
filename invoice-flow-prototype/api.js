/* api.js · API Stub 层 —— 签名即未来真实 API，换实现即接真实后端 */
(function () {
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));
  const ok = (data) => ({ code: 0, msg: 'ok', data });

  // TODO: replace with GET /api/dashboard/summary
  async function fetchDashboard() { await delay(450); return ok(DB); }

  // TODO: replace with GET /api/invoices?status=&dup=&q=
  async function fetchInvoices(f) { await delay(500); return ok(DB.invoices); }

  // TODO: replace with GET /api/prepay/ledger?aging=&q=
  async function fetchLedger() { await delay(500); return ok(DB.ledger); }

  // TODO: replace with POST /api/ticket-relations  { docId, invoiceIds }
  // 提交配票：建立票单关系（在途占用锁定），后续走 OA / 本系统审批
  async function submitTicket(payload) { await delay(700); return ok({ relId: 'REL-2026-1220-041', docId: payload.docId, state: '待复核' }); }

  // TODO: replace with POST /api/reviews/{docId}/approve  → 触发 ERP 回写
  // 审核通过并回写金蝶云星空：核销预付 / 应付入账 / 凭证生成，回执凭证号
  async function approveAndWriteback(docId) { await delay(900); return ok({ voucherNo: '记-2026-1219-0092', erpState: '回执成功' }); }

  // TODO: replace with POST /api/match/{id}/confirm
  async function confirmMatch(id) { await delay(600); return ok({ id, state: '已入账 · 待付款' }); }

  // TODO: replace with POST /api/rules  （变更写审计日志）
  async function saveRules(patch) { await delay(500); return ok({ savedAt: DB.TODAY }); }

  // TODO: replace with POST /api/assistant/chat  （本地大模型，数据不出内网）
  async function sendAssistantMsg(text) {
    await delay(750);
    return ok({ reply: assistantReply(text) });
  }

  function assistantReply(text) {
    const t = (text || '');
    if (/进度|到哪|状态/.test(t)) {
      return '预付单 YF-2026-0317 当前「待收票 · 逾期 12 天」：应交票期限 2026-12-07，已通知经办人张三并升级至部门负责人。你的报销单 BX-0982 正在财务复核。需要我把本次询问同步给催收台账吗？';
    }
    if (/合规|能报|自查|抬头|能不能/.test(t)) {
      return '提交前自查结果：\n① 验真：通过（官方查验渠道）\n② 查重：唯一，全公司历史 + 在途无占用\n③ 抬头 / 税号：与本公司一致\n④ 未命中禁报类目黑名单\n结论：可以提交审批。';
    }
    if (/承诺|寄出|没开|未开|补交|宽限/.test(t)) {
      return '已登记承诺回票日期 2026-12-26（来源：对话应答，留痕 #C-1187）。到期未兑现将按规则再次提醒并升级；我不会自动核销该预付单。';
    }
    if (/月结|对账|三单|差异/.test(t)) {
      return 'INV-7709（乙商贸行 ¥9,800）三单匹配：发票 ⇆ PO-5517（¥10,100）金额差 ¥300，入库数量一致，已差异挂起。建议与供应商核对运费折扣后按订单金额人工调整，或退回补票。';
    }
    if (/账龄|回流|看板|周报|风险/.test(t)) {
      return '本周风险摘要草稿：逾期挂账 ¥86.4 万（128 笔），其中 90 天以上 ¥16.6 万；异常票 7 张（红冲 1 / 走逃 1 / 待复验 1）；本月回流率 92%（环比 +3.5pp）。已生成周报草稿，待人工定稿发布。';
    }
    if (/失败|回写|ERP|金蝶/.test(t)) {
      return '凭证 记-2026-1219-0087 回写失败：科目 6602 在金蝶云星空已禁用。已自动重试 2/5 次；建议先在金蝶恢复科目或改用备选科目，再点「立即重试」，超限后转人工补偿。';
    }
    if (/红冲|作废|异常/.test(t)) {
      return '发票 2431…1122（丙服务中心 ¥8,800）票面红冲：未关联业务单，无需冲回凭证；如后续发现已核销，系统会生成红字凭证待办并回退已核销金额。';
    }
    if (/期限|规则|配置|催办/.test(t)) {
      return '交票期限默认为付款后 15 天，可在「预警与配置 → 催办规则」修改；升级级数 L1 经办人 → L2 部门负责人 → L3 分管领导，本期未启用冻结管控。我可以带你去对应配置项，变更全程留痕。';
    }
    return '收到。演示环境中我基于票池与台账数据作答；你可以让我：交票配票、查进度、提交前合规自查、解释回写失败、对账差异说明或生成风险周报草稿。';
  }

  window.API = { fetchDashboard, fetchInvoices, fetchLedger, submitTicket, approveAndWriteback, confirmMatch, saveRules, sendAssistantMsg, assistantReply };
})();
