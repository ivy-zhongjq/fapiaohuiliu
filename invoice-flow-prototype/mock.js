/* mock.js —— 演示数据（口径基准：TODAY=2026-12-19；交票期限=付款日+15天）
   预付/月结允许一票分次核销；报销类一票一报；本期不做发票冻结管控 */
window.DB = (function () {
  var TODAY = '2026-12-19';

  var COMPANY = {
    name: '杭州云启科技有限公司',
    taxNo: '91330106MA2GL0XX1A',
    bank: '招商银行杭州分行营业部 **** **** 6688',
    erp: '金蝶云星空（演示环境）',
    finance: ['张敏 · 财务经理', '李婧 · 应付会计', '周远 · 费用会计']
  };

  /* 工作台 KPI（harness 校验点：128 / 86.4 / 92%） */
  var kpis = [
    { key: 'due', label: '本期应交票', val: '128', unit: '张', foot: '12月账期 · <span class="num">486.0万</span>', ic: 'receipt-text', page: 'ledger' },
    { key: 'reflux', label: '发票回流率', val: '86.4', unit: '%', foot: '目标 90% · 还差 3.6pct', ic: 'trending-up', page: 'ledger' },
    { key: 'ontime', label: '按期交票率', val: '92', unit: '%', foot: '<span class="up">环比 +1.8pct</span>', ic: 'circle-check', page: 'ledger' },
    { key: 'risk', label: '逾期未交票', val: '14', unit: '张 · 32.5万', foot: '最长逾期 26 天', ic: 'alert-triangle', warn: true, page: 'ledger' }
  ];

  /* 账龄分布（dashboard 条形 + 台账筛选共用口径） */
  var aging = [
    { key: 'notdue', label: '未到期', count: 82, amount: 2100000, cls: '' },
    { key: 'd7', label: '7 天内到期', count: 18, amount: 842000, cls: 'w2' },
    { key: 'd15', label: '8-15 天临期', count: 14, amount: 536000, cls: 'w2' },
    { key: 'over', label: '已逾期', count: 14, amount: 325000, cls: 'w3' }
  ];

  var reflux = { rate: 86.4, target: 90, received: 110, total: 128, lack: 18 };

  var todos = [
    { id: 't1', tag: '验真', tagCls: 'tag-warn', title: '3 张发票验真失败，待人工核验', sub: '蓝鲸广告 Q4 推广发票金额与税务底账不符', page: 'pool' },
    { id: 't2', tag: '审批', tagCls: 'tag-info', title: '4 张提单待财务审核', sub: '含 1 笔预付核销（中科慧联 12 万）', page: 'review' },
    { id: 't3', tag: '核销', tagCls: 'tag-partner', title: '2 笔核销存在金额差异', sub: '合计差异 4,000 元，需确认处理方式', page: 'match' },
    { id: 't4', tag: '催收', tagCls: 'tag-danger', title: '捷诚物流 10 月账期逾期 26 天', sub: '23,800 元未交票，已触发升级规则', page: 'ledger' }
  ];

  /* 统一发票池 */
  var invoices = [
    { id: 'i1', no: 'INV-2026-0341', supplier: '深圳市迅达电子有限公司', item: '工控主板采购（12月第一批）', amount: 128000, invoicedAt: '2026-12-14', dueDate: '2026-12-28', status: 'verified', dup: false, payTerm: '月结' },
    { id: 'i2', no: 'INV-2026-0342', supplier: '深圳市迅达电子有限公司', item: '工控主板采购（12月第二批）', amount: 96000, invoicedAt: '2026-12-15', dueDate: '2026-12-30', status: 'occupied', dup: false, payTerm: '月结', occupyBy: '采购订单 PO-2026-1108（已付定金）' },
    { id: 'i3', no: 'INV-2026-0350', supplier: '北京中科慧联信息技术有限公司', item: '设备云平台 SaaS 年费', amount: 52000, invoicedAt: '2026-12-10', dueDate: '2026-12-25', status: 'verified', dup: false, payTerm: '预付' },
    { id: 'i4', no: 'INV-2026-0351', supplier: '北京中科慧联信息技术有限公司', item: '产线数据对接实施服务', amount: 24000, invoicedAt: '2026-12-16', dueDate: '2026-12-31', status: 'received', dup: false, payTerm: '预付' },
    { id: 'i5', no: 'INV-2026-0355', supplier: '上海蓝鲸广告传媒有限公司', item: 'Q4 品牌推广服务费', amount: 88000, invoicedAt: '2026-12-08', dueDate: '2026-12-23', status: 'abnormal', dup: false, payTerm: '预付', abnormal: '验真失败：票面金额与税务底账不一致（差 8,000 元）' },
    { id: 'i6', no: 'INV-2026-0356', supplier: '广州捷诚物流有限公司', item: '12月华东干线运输费', amount: 15600, invoicedAt: '2026-12-12', dueDate: '2026-12-27', status: 'verified', dup: true, payTerm: '月结', dupNote: '与 11 月 INV-2026-0312 连号且金额相同，疑似重复' },
    { id: 'i7', no: 'INV-2026-0360', supplier: '深圳市迅达电子有限公司', item: '11月账期尾款（已核销）', amount: 64000, invoicedAt: '2026-11-20', dueDate: '2026-12-05', status: 'booked', dup: false, payTerm: '月结', voucher: 'PZ-20261212-0061' },
    { id: 'i8', no: 'INV-2026-0361', supplier: '北京中科慧联信息技术有限公司', item: '年度运维服务费（分次核销）', amount: 120000, invoicedAt: '2026-12-06', dueDate: '2026-12-21', status: 'verified', dup: false, payTerm: '预付', partial: { total: 120000, used: 80000, remain: 40000 } },
    { id: 'i9', no: 'INV-2026-0362', supplier: '上海蓝鲸广告有限公司', item: '12月信息流投放费', amount: 30000, invoicedAt: '2026-12-17', dueDate: '2027-01-01', status: 'verified', dup: false, payTerm: '月结', supplierIssue: '票面抬头「上海蓝鲸广告有限公司」与主数据「上海蓝鲸广告传媒有限公司」不一致' },
    { id: 'i10', no: 'INV-2026-0363', supplier: '广州捷诚物流有限公司', item: '11月仓储服务费', amount: 8200, invoicedAt: '2026-12-13', dueDate: '2026-12-28', status: 'verified', dup: false, payTerm: '月结' }
  ];

  var invoiceMeta = {
    statusLabel: {
      received: { txt: '已收票 · 待验真', cls: 'tag-gray' },
      verified: { txt: '验真通过', cls: 'tag-primary' },
      abnormal: { txt: '验真异常', cls: 'tag-danger' },
      occupied: { txt: '已占用', cls: 'tag-partner' },
      booked: { txt: '已入账', cls: 'tag-info' }
    },
    steps: ['供应商开票', '上传 / 交付', '验真查重', '占用匹配', '提交审批', 'ERP 入账'],
    demoStates: [
      { key: 'fresh', label: '刚收到票' },
      { key: 'verified', label: '验真通过' },
      { key: 'dup', label: '疑似重复' },
      { key: 'abnormal', label: '验真异常' }
    ]
  };

  /* 预付催收台账（行 = 供应商 × 账期；dueDate = 付款日 + 15 天） */
  var ledger = [
    {
      id: 'L1', supplier: '深圳市迅达电子有限公司', period: '2026-12', payDate: '2026-12-05', dueDate: '2026-12-20',
      amount: 224000, invCount: 2, status: 'duesoon', overdueDays: 0, terms: '月结',
      dunLog: [{ at: '2026-12-16', way: '企业微信提醒', note: '系统自动提醒：明天到期' }]
    },
    {
      id: 'L2', supplier: '北京中科慧联信息技术有限公司', period: '2026-11', payDate: '2026-11-28', dueDate: '2026-12-13',
      amount: 76000, invCount: 1, status: 'overdue', overdueDays: 6, terms: '预付',
      promise: { date: '2026-12-21', note: '对方财务承诺 12-21 前寄出', by: '李婧', at: '2026-12-14' },
      dunLog: [
        { at: '2026-12-13', way: '企业微信', note: '到期日自动催收' },
        { at: '2026-12-14', way: '电话', note: '对方承诺 12-21 前寄出，已留痕' }
      ]
    },
    {
      id: 'L3', supplier: '上海蓝鲸广告传媒有限公司', period: '2026-11', payDate: '2026-12-10', dueDate: '2026-12-25',
      amount: 88000, invCount: 1, status: 'ok', overdueDays: 0, terms: '预付',
      dunLog: [{ at: '2026-12-17', way: '企业微信', note: '临期提醒：12-25 到期，对方已确认开票' }]
    },
    {
      id: 'L4', supplier: '广州捷诚物流有限公司', period: '2026-10', payDate: '2026-11-08', dueDate: '2026-11-23',
      amount: 23800, invCount: 1, status: 'overdue', overdueDays: 26, terms: '月结', escalated: true,
      dunLog: [
        { at: '2026-11-23', way: '企业微信+短信', note: '到期日自动催收' },
        { at: '2026-11-26', way: '电话', note: '对方称月底统一寄出，未兑现' },
        { at: '2026-12-03', way: '升级', note: '逾期 10 天，升级至采购负责人' },
        { at: '2026-12-19', way: '升级', note: '逾期 26 天，建议升级至财务负责人并暂停合作评审' }
      ]
    },
    {
      id: 'L5', supplier: '深圳市迅达电子有限公司', period: '2027-01', payDate: '2027-01-05', dueDate: '2027-01-20',
      amount: 186000, invCount: 1, status: 'notdue', overdueDays: 0, terms: '月结', dunLog: []
    }
  ];

  /* 财务审核台 */
  var reviews = [
    { id: 'r1', ticket: 'SP-2026-12-0342', type: '采购付款', invId: 'i3', amount: 52000, submitter: '王磊 · 采购部', submitAt: '2026-12-18 15:20', status: 'pending', node: '应付会计 → 财务经理', note: '关联预付单 PRE-2026-0208，核销 52,000 元' },
    { id: 'r2', ticket: 'SP-2026-12-0345', type: '费用报销', invId: 'i10', amount: 8200, submitter: '陈晨 · 行政部', submitAt: '2026-12-19 09:47', status: 'pending', node: '部门负责人 → 费用会计', note: '仓储服务费，一票一报' },
    { id: 'r3', ticket: 'SP-2026-12-0338', type: '采购付款', invId: 'i7', amount: 64000, submitter: '王磊 · 采购部', submitAt: '2026-12-11 10:02', status: 'approved', node: '已通过', voucher: 'PZ-20261212-0061' },
    { id: 'r4', ticket: 'SP-2026-12-0347', type: '预付核销', invId: 'r4', amount: 120000, submitter: '李婧 · 财务部', submitAt: '2026-12-19 11:30', status: 'pending', node: '应付会计 → 财务经理', note: '年度运维费第 3 次核销（分次）' }
  ];
  /* r4 用合成发票 INV-7712（预付分次核销场景，不在发票池明细里） */
  var reviewInvFake = {
    id: 'r4', no: 'INV-7712', supplier: '北京中科慧联信息技术有限公司', item: '年度运维服务费（第 3/3 次核销）',
    amount: 120000, invoicedAt: '2026-11-28', dueDate: '2026-12-13', status: 'verified',
    partial: { total: 120000, used: 80000, remain: 40000 }
  };

  var erpWritebackDemo = {
    title: '审批通过 → ERP 回写链路（演示）',
    steps: [
      { txt: '财务经理审批通过', t: 'T+0 · 立即', done: true },
      { txt: '生成付款凭证（应付模块）', t: 'T+0 · 自动', done: true },
      { txt: '写入金蝶云星空', t: 'T+0 · 接口', done: true },
      { txt: '回执凭证号 · 台账联动更新', t: 'T+0 · 自动', done: true }
    ]
  };

  /* 月结匹配台 */
  var matchRows = [
    { id: 'm1', type: '预付核销', supplier: '北京中科慧联信息技术有限公司', prepaidNo: 'PRE-2026-0208', expect: 52000, invoiced: 52000, diff: 0, status: 'ready', invNo: 'INV-2026-0350' },
    { id: 'm2', type: '月结核销', supplier: '深圳市迅达电子有限公司', prepaidNo: 'ST-2026-12', expect: 224000, invoiced: 224000, diff: 0, status: 'ready', invNo: 'INV-2026-0341 / 0342' },
    { id: 'm3', type: '预付核销', supplier: '上海蓝鲸广告传媒有限公司', prepaidNo: 'PRE-2026-0195', expect: 92000, invoiced: 88000, diff: 4000, status: 'diff', invNo: 'INV-2026-0355', diffNote: '合同约定含 8,000 元保证金，发票未含' },
    { id: 'm4', type: '月结核销', supplier: '广州捷诚物流有限公司', prepaidNo: 'ST-2026-11', expect: 15600, invoiced: 15600, diff: 0, status: 'attach', invNo: 'INV-2026-0356', attachNote: '缺少运输签收单，需补挂业务单据' }
  ];

  /* 预警中心 */
  var alerts = [
    { id: 'a1', level: 'high', title: '捷诚物流 10 月账期逾期 26 天', desc: '23,800 元未交票，已触发升级规则（逾期 10 天→采购负责人）', page: 'ledger', time: '今天 09:00', ic: 'alert-triangle' },
    { id: 'a2', level: 'high', title: '蓝鲸广告 Q4 推广发票验真失败', desc: '票面金额与税务底账不一致（差 8,000 元），待人工核验', page: 'pool', time: '昨天 16:42', ic: 'shield-alert' },
    { id: 'a3', level: 'mid', title: '2 笔核销金额差异待处理', desc: '合计差异 4,000 元，超过单笔 3,000 元容差阈值', page: 'match', time: '昨天 11:20', ic: 'scale' },
    { id: 'a4', level: 'mid', title: '迅达电子 12-20 到期交票', desc: '224,000 元 · 2 张发票，明天到期，系统已发企业微信提醒', page: 'ledger', time: '昨天 09:00', ic: 'clock' },
    { id: 'a5', level: 'low', title: '回流率低于目标 3.6pct', desc: '本月 86.4% vs 目标 90%，缺口集中在迅达、蓝鲸两家供应商', page: 'assistant', time: '12-17', ic: 'trending-down' }
  ];

  /* 预警与配置 */
  var rules = {
    dun: [
      { offset: '到期前 3 天', action: '企业微信提醒', to: '采购对接人' },
      { offset: '到期日', action: '企业微信 + 短信', to: '采购对接人 + 供应商' },
      { offset: '逾期 3 天', action: '提醒升级', to: '采购负责人' },
      { offset: '逾期 10 天', action: '升级 + 月报标记', to: '财务负责人' }
    ],
    verify: { txt: '自动验真：对接税务底账比对（金额/抬头/税号），失败转人工核验', on: true },
    dup: { txt: '查重：同供应商 7 天内连号 / 同金额 / 同品名 → 标记疑似重复，提交时二次确认', on: true },
    book: { txt: '自动入账：审批通过 T+1 生成凭证并回写 ERP，回执失败重试 3 次后转人工', on: true },
    tolerance: { txt: '核销容差：单笔差异 ≤ 3,000 元自动通过，超过则转差异处理', on: true }
  };

  var permLog = [
    { at: '2026-12-19 11:30', txt: '李婧（应付会计）提交预付核销单 SP-2026-12-0347' },
    { at: '2026-12-19 09:47', txt: '陈晨（行政部）提交报销单 SP-2026-12-0345' },
    { at: '2026-12-18 15:20', txt: '王磊（采购部）提交采购付款单 SP-2026-12-0342' },
    { at: '2026-12-16 14:05', txt: '张敏（财务经理）修改催收规则：逾期 10 天升级对象由采购负责人改为财务负责人' },
    { at: '2026-12-12 10:31', txt: '系统自动写入凭证 PZ-20261212-0061（金蝶云星空回执成功）' }
  ];

  /* 资金 / 预付台账 */
  var wallet = {
    prepaid: [
      { supplier: '北京中科慧联信息技术有限公司', no: 'PRE-2026-0208', total: 120000, used: 80000, remain: 40000 },
      { supplier: '上海蓝鲸广告传媒有限公司', no: 'PRE-2026-0195', total: 92000, used: 4000, remain: 88000, note: '4,000 元保证金暂挂' }
    ],
    monthly: [{ supplier: '深圳市迅达电子有限公司', period: '2026-12', limit: 500000, used: 224000 }]
  };

  /* 业务单据（提单挂接 / 补挂用） */
  var bizDocs = [
    { id: 'PO-2026-1108', type: '采购订单', supplier: '深圳市迅达电子有限公司', amount: 96000, status: '已付定金', inv: 'i2' },
    { id: 'PRE-2026-0208', type: '预付单', supplier: '北京中科慧联信息技术有限公司', amount: 120000, status: '待发票核销', inv: 'i8' },
    { id: 'PRE-2026-0195', type: '预付单', supplier: '上海蓝鲸广告传媒有限公司', amount: 92000, status: '部分核销', inv: 'i5' },
    { id: 'BR-2026-0231', type: '报销单', supplier: '—', amount: 8200, status: '待配票', inv: 'i10' }
  ];

  var myProgress = { submitted: 12, approved: 9, pending: 3, returned: 0 };

  /* 发票小助手 */
  var chatSeed = [
    { role: 'ai', name: '发票小助手', time: '09:00', text: '早上好，李婧。今日要点：\n1. 蓝鲸广告 Q4 推广发票验真失败，待人工核验；\n2. 2 笔核销金额差异待确认；\n3. 迅达电子 22.4 万明天到期交票。\n需要我起草提单、汇总审批或查回流缺口吗？' },
    { role: 'user', name: '我', time: '09:02', text: '本月回流率怎么样？缺口在哪？' },
    { role: 'ai', name: '发票小助手', time: '09:02', text: '本月回流率 86.4%，低于 90% 目标 3.6pct。\n主要缺口：\n· 迅达电子：12 月账期 2 张票未到（22.4 万，明天到期）；\n· 蓝鲸广告：Q4 推广票验真失败卡在异常池（8.8 万）。\n按当前催收节奏预测，月末可回到 89% 左右。', basis: '数据来源：统一发票池 + 交票台账（截至 2026-12-19）' }
  ];

  var scnGroups = [
    { group: '提单辅助', items: [{ key: 'draft', label: '帮我起草提单' }, { key: 'check', label: '提单前合规检查' }] },
    { group: '审批辅助', items: [{ key: 'summary', label: '汇总待审批单' }] },
    { group: '核销辅助', items: [{ key: 'match', label: '找出核销差异' }] },
    { group: '风险分析', items: [{ key: 'risk', label: '生成本月风险周报草稿' }] }
  ];

  var quickChips = ['本月回流缺口', '明天到期的票', '待审批汇总', '帮我起草提单'];

  return {
    TODAY: TODAY, COMPANY: COMPANY, kpis: kpis, aging: aging, reflux: reflux, todos: todos,
    invoices: invoices, invoiceMeta: invoiceMeta, ledger: ledger, reviews: reviews,
    reviewInvFake: reviewInvFake, erpWritebackDemo: erpWritebackDemo, matchRows: matchRows,
    alerts: alerts, rules: rules, permLog: permLog, wallet: wallet, bizDocs: bizDocs,
    myProgress: myProgress, chatSeed: chatSeed, scnGroups: scnGroups, quickChips: quickChips
  };
})();
