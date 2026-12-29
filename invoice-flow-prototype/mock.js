/* mock.js · 单一数据源（演示数据，口径基准日 2026-12-19；交票期限=付款日+15天） */
window.DB = (() => {
  const TODAY = '2026-12-19';
  const COMPANY = { name: '杭州云衡科技有限公司', tax: '91330106MA2CGT4X0X' };

  /* ---------- 看板 ---------- */
  const kpis = {
    pendingPrepay: { count: 128, unit: '笔', label: '待收票预付单' },
    overdueAmount: { amount: 864000, label: '逾期挂账金额' },
    transitInvoices: { count: 23, unit: '张', label: '在途报销票据' },
    abnormalInvoices: { count: 7, unit: '张', label: '异常 / 红冲发票' },
  };
  const aging = [
    { bucket: '30 天内', count: 82, amount: 286000 },
    { bucket: '30–90 天', count: 34, amount: 412000 },
    { bucket: '90 天以上', count: 12, amount: 166000 },
  ];
  const reflux = { rate: 92, delta: 3.5, collected: 1024, pending: 89, trend: [86, 88, 89, 90, 91, 92], weeks: ['11/17', '11/24', '12/01', '12/08', '12/15', '本周'] };
  const todos = [
    { type: '预付催收', tag: 'tag-danger', tagTxt: '逾期 12 天', doc: 'YF-2026-0317', desc: '甲科技 / 设备采购 · 待收票', amount: 12000, owner: '张三', due: '2026-12-07', act: '催办', jump: 'ledger' },
    { type: '报销审核', tag: 'tag-gray', tagTxt: '待审核', doc: 'BX-0982', desc: '李四 / 业务招待费', amount: 3680, owner: '李四', due: '—', act: '去审核', jump: 'review' },
    { type: '发票预警', tag: 'tag-danger', tagTxt: '红冲预警', doc: '2431…1122', desc: '丙服务中心 · 票面红冲', amount: 8800, owner: '—', due: '—', act: '查看', jump: 'alert' },
    { type: '预付催收', tag: 'tag-danger', tagTxt: '逾期 50 天', doc: 'YF-2026-0288', desc: '戊广告 / 服务外包 · 已升级', amount: 6500, owner: '刘洋', due: '2026-10-30', act: '继续升级', jump: 'ledger' },
    { type: '预付催收', tag: 'tag-partner', tagTxt: '部分核销', doc: 'YF-2026-0265', desc: '庚软件 / SaaS 年费 · 长期挂账', amount: 15000, owner: '王芳', due: '2026-10-13', act: '查看', jump: 'ledger' },
    { type: '回写异常', tag: 'tag-danger', tagTxt: '回写失败', doc: '记-…0087', desc: '金蝶回写失败 · 已重试 2 次', amount: 26000, owner: '—', due: '—', act: '处理', jump: 'alert' },
  ];

  /* ---------- 统一发票池 ---------- */
  const invoices = [
    { id: 'i1', no: '2431 2000 0001 2345 6789', type: '数电票 · 增值税专用发票', seller: '甲科技有限公司', sellerTax: '91330106MA2HJK3L0Q', amount: 12000, net: 10619.47, tax: 1380.53, date: '2026-12-10', verify: '通过', dup: '唯一', biz: 'YF-2026-0317', bizState: '在途', channel: '服务商接口', status: '已配单 · 流程在途', stateKey: 'transit' },
    { id: 'i2', no: '04418 00921', type: '增值税专用发票（纸质）', seller: '乙商贸行', sellerTax: '91330105MA2BCC8D1W', amount: 1360, net: 1203.54, tax: 156.46, date: '2026-12-11', verify: '通过', dup: '已被 BX-0982 占用', biz: 'BX-0982（在途）', bizState: '在途', channel: '员工上传', status: '已配单 · 流程在途', stateKey: 'transit' },
    { id: 'i3', no: '2431 2000 0001 9876 1122', type: '数电票 · 普通发票', seller: '丙服务中心', sellerTax: '91330108MA2DDN5P2K', amount: 8800, net: 8301.89, tax: 498.11, date: '2026-12-08', verify: '红冲', dup: '唯一', biz: '—', bizState: '', channel: '服务商接口', status: '红冲 / 作废（预警）', stateKey: 'abnormal' },
    { id: 'i4', no: '2431 2000 0002 5566 3344', type: '数电票 · 增值税专用发票', seller: '丁律师事务所', sellerTax: '91330109MA2EEQ7R3M', amount: 30000, net: 28301.89, tax: 1698.11, date: '2026-12-05', verify: '通过', dup: '唯一', biz: 'YF-2026-0302', bizState: '待配单', channel: '服务商接口', status: '验真通过 · 待配单', stateKey: 'ready' },
    { id: 'i5', no: '04419 71203', type: '增值税专用发票（纸质）', seller: '戊广告传媒', sellerTax: '91330104MA2FFK9T4N', amount: 6500, net: 6132.08, tax: 367.92, date: '2026-11-02', verify: '通过', dup: '唯一', biz: 'YF-2026-0288', bizState: '在途', channel: '员工上传（扫描）', status: '已配单 · 流程在途', stateKey: 'transit' },
    { id: 'i6', no: '2431 2000 0003 7788 9900', type: '铁路电子客票（火车票）', seller: '乘车人：王芳', sellerTax: '—', amount: 563, net: 516.51, tax: 46.49, date: '2026-12-06', verify: '通过', dup: '唯一', biz: 'BX-0985', bizState: '在途', channel: '卡包导入', status: '已配单 · 流程在途', stateKey: 'transit' },
    { id: 'i7', no: '2431 2000 0003 4455 6677', type: '数电票 · 增值税专用发票', seller: '己物流运输', sellerTax: '91330107MA2GGP2U5V', amount: 8800, net: 8073.39, tax: 726.61, date: '2026-12-01', verify: '待验真', dup: '唯一', biz: '—', bizState: '', channel: '服务商接口', status: '已归集 · 待验真', stateKey: 'pending' },
    { id: 'i8', no: '2431 2000 0004 1122 3344', type: '数电票 · 增值税专用发票', seller: '庚软件技术', sellerTax: '91330106MA2HHM6W7X', amount: 9000, net: 8490.57, tax: 509.43, date: '2026-09-30', verify: '通过', dup: '分次核销 ¥9,000 / ¥15,000', biz: 'YF-2026-0265（在途 · 部分）', bizState: '部分核销', channel: '服务商接口', status: '已配单 · 部分核销', stateKey: 'partial' },
    { id: 'i9', no: '04420 33125', type: '增值税普通发票（纸质）', seller: '辛印务', sellerTax: '91330103MA2JJN8Y9Z', amount: 2300, net: 2169.81, tax: 130.19, date: '2026-12-14', verify: '通过', dup: '唯一', biz: '—', bizState: '', channel: '员工上传', status: '验真通过 · 待配单', stateKey: 'ready' },
    { id: 'i10', no: '2431 2000 0004 9090 8080', type: '数电票 · 增值税专用发票', seller: '壬管理咨询', sellerTax: '91330102MA2KKP9Z0A', amount: 20000, net: 18867.92, tax: 1132.08, date: '2026-11-18', verify: '通过', dup: '唯一', biz: 'YF-2026-0310（已核销）', bizState: '已核销', channel: '服务商接口', status: '已入账 · 已核销锁定', stateKey: 'locked' },
    { id: 'i11', no: '2431 2000 0005 1212 3434', type: '航空运输电子客票行程单', seller: '乘车人：郭涛', sellerTax: '—', amount: 1450, net: 1330.28, tax: 119.72, date: '2026-12-09', verify: '通过', dup: '唯一', biz: 'BX-0987', bizState: '在途', channel: '邮箱解析', status: '已配单 · 流程在途', stateKey: 'transit' },
    { id: 'i12', no: '2431 2000 0005 5656 7878', type: '数电票 · 增值税专用发票', seller: '癸贸易有限公司', sellerTax: '91330101MA2LLQ1A2B', amount: 15600, net: 14672.57, tax: 927.43, date: '2026-11-25', verify: '走逃异常', dup: '唯一', biz: '—', bizState: '', channel: '服务商接口', status: '异常挂起（销方走逃）', stateKey: 'abnormal' },
  ];
  const invoiceMeta = (inv) => [
    ['发票类型', inv.type], ['发票号码', inv.no], ['开票日期', inv.date],
    ['销方名称', inv.seller], ['销方税号', inv.sellerTax], ['购方税号', COMPANY.tax],
    ['不含税金额', '¥' + inv.net.toFixed(2)], ['税额', '¥' + inv.tax.toFixed(2)],
    ['价税合计', '¥' + inv.amount.toFixed(2)], ['来源渠道', inv.channel],
    ['原件格式', inv.channel.indexOf('服务商') > -1 ? 'OFD + XML（数电）' : 'PDF 版式文件'],
    ['文件哈希', 'SHA-256 · 6f3a…c912（防篡改校验）'],
  ];

  /* ---------- 预付催收台账 ---------- */
  const ledger = [
    { id: 'l1', no: 'YF-2026-0317', supplier: '甲科技有限公司', purpose: '设备采购', amount: 12000, paidDate: '2026-11-22', dueDate: '2026-12-07', agingTag: 'tag-danger', agingTxt: '逾期 12 天', dunning: '已通知经办人', owner: '张三', dept: '研发一部', act: 'upgrade' },
    { id: 'l2', no: 'YF-2026-0302', supplier: '丁律师事务所', purpose: '法律顾问年费', amount: 30000, paidDate: '2026-12-05', dueDate: '2026-12-20', agingTag: 'tag-partner', agingTxt: '临期 1 天', dunning: '待提醒', owner: '李四', dept: '综合管理部', act: 'dun' },
    { id: 'l3', no: 'YF-2026-0288', supplier: '戊广告传媒', purpose: '服务外包费', amount: 6500, paidDate: '2026-10-15', dueDate: '2026-10-30', agingTag: 'tag-danger', agingTxt: '逾期 50 天', dunning: '已升级部门负责人', owner: '刘洋', dept: '市场部', act: 'upgrade' },
    { id: 'l4', no: 'YF-2026-0265', supplier: '庚软件技术', purpose: 'SaaS 平台年费', amount: 15000, paidDate: '2026-09-28', dueDate: '2026-10-13', agingTag: 'tag-danger', agingTxt: '逾期 67 天 · 长期挂账', dunning: '已升级分管领导', owner: '王芳', dept: '研发一部', act: 'upgrade', partial: '已核销 ¥9,000 / ¥15,000（分次交票）' },
    { id: 'l5', no: 'YF-2026-0321', supplier: '己物流运输', purpose: '运输费预付', amount: 8800, paidDate: '2026-12-08', dueDate: '2026-12-23', agingTag: 'tag-gray', agingTxt: '未到期', dunning: '未提醒', owner: '郭涛', dept: '供应链部', act: 'view' },
    { id: 'l6', no: 'YF-2026-0333', supplier: '辛印务', purpose: '会议材料印制', amount: 2300, paidDate: '2026-12-15', dueDate: '2026-12-30', agingTag: 'tag-gray', agingTxt: '未到期', dunning: '未提醒', owner: '张三', dept: '综合管理部', act: 'view' },
    { id: 'l7', no: 'YF-2026-0310', supplier: '壬管理咨询', purpose: '管理咨询费', amount: 20000, paidDate: '2026-11-10', dueDate: '2026-11-25', agingTag: 'tag-primary', agingTxt: '已核销结清', dunning: '已结清', owner: '李四', dept: '综合管理部', act: 'view', settled: '2026-11-21 交票核销' },
    { id: 'l8', no: 'YF-2026-0340', supplier: '癸会展服务', purpose: '展位费预付', amount: 45000, paidDate: '2026-12-18', dueDate: '2027-01-02', agingTag: 'tag-gray', agingTxt: '未到期', dunning: '未提醒', owner: '刘洋', dept: '市场部', act: 'view' },
  ];

  /* ---------- 财务审核台 ---------- */
  const reviews = [
    {
      id: 'r1', no: 'BX-0982', type: '报销单', tag: 'tag-gray', tagTxt: '待审', person: '李四', dept: '市场部', amount: 3680, purpose: '客户答谢工作餐（12 月 2 日）',
      invoices: ['i2'],
      match: { '费用类型': '业务招待费', '成本中心': '市场部', '科目映射': '6602-业务招待费', '匹配依据': '销方 + 金额 + 费用类型（自动匹配）' },
      voucher: { head: '凭证预览 · 记账凭证（回写金蝶云星空）', lines: [['借：管理费用-业务招待费', 3265.49], ['借：应交税费-应交增值税（进项税额）', 414.51], ['贷：应付职工报销款-李四', 3680.00]], total: 3680.00 },
      ai: '建议：通过。验真通过、查重唯一、票单金额一致、未命中禁报类目；招待费标准内（人均 ¥263）。',
    },
    {
      id: 'r2', no: 'BX-0985', type: '报销单', tag: 'tag-gray', tagTxt: '待审', person: '王芳', dept: '研发一部', amount: 5400, purpose: '客户现场支持差旅（高铁 + 市内交通）',
      invoices: ['i6'],
      match: { '费用类型': '差旅费', '成本中心': '研发一部', '科目映射': '6601-差旅费', '匹配依据': '乘车人 + 日期区间（自动匹配）' },
      voucher: { head: '凭证预览 · 记账凭证（回写金蝶云星空）', lines: [['借：研发费用-差旅费', 4954.13], ['借：应交税费-应交增值税（进项税额 · 铁路 9% 计算抵扣）', 445.87], ['贷：应付职工报销款-王芳', 5400.00]], total: 5400.00 },
      ai: '建议：通过。铁路电子客票按 9% 计算抵扣已复核；同行程连号票据已提示核对。',
    },
    {
      id: 'r3', no: 'YF-2026-0317', type: '预付核销', tag: 'tag-warn', tagTxt: '逾期 12 天', person: '张三', dept: '研发一部', amount: 12000, purpose: '设备采购预付核销（先款后票）',
      invoices: ['i1'],
      match: { '核销对象': '预付账款-甲科技有限公司', '成本中心': '研发一部', '资产/科目': '固定资产-办公设备', '匹配依据': '供应商 + 金额一致（自动匹配）' },
      voucher: { head: '凭证预览 · 预付核销凭证（回写金蝶云星空）', lines: [['借：固定资产-办公设备', 10619.47], ['借：应交税费-应交增值税（进项税额）', 1380.53], ['贷：预付账款-甲科技有限公司', 12000.00]], total: 12000.00 },
      ai: '建议：通过。票单供应商与金额一致；该预付已逾期 12 天，核销后账龄清零并自动关闭催办任务。',
    },
    {
      id: 'r4', no: 'MS-2026-0117', type: '月结复核', tag: 'tag-gray', tagTxt: '待复核', person: '应付会计', dept: '供应链部', amount: 26000, purpose: '丙服务中心 12 月服务费（三单匹配通过）',
      invoices: ['i3'],
      match: { '三单匹配': 'INV-7712 ⇆ PO-5520 ⇆ RK-8831', '数量/金额': '100 件 · 全部一致', '科目映射': '6602-服务费', '匹配依据': '三单自动匹配（差异 ¥0）' },
      voucher: { head: '凭证预览 · 应付凭证（回写金蝶云星空）', lines: [['借：管理费用-服务费', 24528.30], ['借：应交税费-应交增值税（进项税额）', 1471.70], ['贷：应付账款-丙服务中心', 26000.00]], total: 26000.00 },
      ai: '建议：通过。三单匹配一致，纳入付款计划后由 SRM / OA 安排付款。',
    },
    {
      id: 'r5', no: 'BX-0987', type: '报销单', tag: 'tag-partner', tagTxt: '待复验', person: '郭涛', dept: '供应链部', amount: 1450, purpose: '出差航空差旅（行程单）',
      invoices: ['i11'],
      match: { '费用类型': '差旅费', '成本中心': '供应链部', '科目映射': '6601-差旅费', '匹配依据': '乘车人 + 行程日期（自动匹配）' },
      voucher: { head: '凭证预览 · 记账凭证（复验通过前不得放行）', lines: [['借：管理费用-差旅费', 1330.28], ['借：应交税费-应交增值税（进项税额 · 航空 9% 计算抵扣）', 119.72], ['贷：应付职工报销款-郭涛', 1450.00]], total: 1450.00 },
      ai: '提示：查验接口排队超限，本单标注「待复验」。复验通过前系统不放行，不得直接审核通过。',
      holdVerify: true,
    },
  ];
  const erpWritebackDemo = { no: '记-2026-1219-0087', erp: '金蝶云星空 V9.1', state: '回执成功', time: TODAY + ' 15:42' };

  /* ---------- 月结匹配台 ---------- */
  const matchRows = [
    { id: 'm1', inv: 'INV-7712', seller: '丙服务中心', invAmt: 26000, po: 'PO-5520', poAmt: 26000, rk: 'RK-8831', amtTxt: '一致', amtTag: 'tag-info', qtyTxt: '一致（100 件）', qtyTag: 'tag-info', status: '匹配通过', stTag: 'tag-primary', act: 'confirm' },
    { id: 'm2', inv: 'INV-7709', seller: '乙商贸行', invAmt: 9800, po: 'PO-5517', poAmt: 10100, rk: 'RK-8826', amtTxt: '差 ¥300', amtTag: 'tag-danger', qtyTxt: '一致（30 件）', qtyTag: 'tag-info', status: '差异挂起', stTag: 'tag-danger', act: 'diff' },
    { id: 'm3', inv: 'INV-7715', seller: '己物流运输', invAmt: 12300, po: 'PO-5531', poAmt: 12300, rk: 'RK-8840', amtTxt: '一致', amtTag: 'tag-info', qtyTxt: '一致', qtyTag: 'tag-info', status: '待复核', stTag: 'tag-gray', act: 'confirm' },
    { id: 'm4', inv: 'INV-7718', seller: '癸贸易有限公司', invAmt: 15600, po: '未关联', poAmt: null, rk: '未关联', amtTxt: '—', amtTag: 'tag-gray', qtyTxt: '—', qtyTag: 'tag-gray', status: '待匹配（销方异常）', stTag: 'tag-warn', act: 'attach' },
    { id: 'm5', inv: 'INV-7721', seller: '庚软件技术', invAmt: 6000, po: 'PO-5540', poAmt: 6000, rk: 'RK-8852', amtTxt: '一致', amtTag: 'tag-info', qtyTxt: '差 5 套（45/50）', qtyTag: 'tag-danger', status: '差异挂起', stTag: 'tag-danger', act: 'diff' },
  ];

  /* ---------- 预警与配置 ---------- */
  const alerts = [
    { id: 'a1', icon: 'red', kind: '红冲预警', title: '发票 2431…1122（丙服务中心 ¥8,800）已被红冲', desc: '票面状态异常，当前未关联业务单；如已核销需冲回', actions: [{ txt: '生成红字处理待办', act: 'alertTodo' }, { txt: '查看原件', act: 'alertView' }] },
    { id: 'a2', icon: 'red', kind: '回写失败', title: '凭证 记-2026-1219-0087 回写金蝶云星空失败', desc: '失败原因：凭证科目 6602 已禁用 · 自动重试 2/5 次 · 单据 MS-2026-0117', actions: [{ txt: '立即重试', act: 'alertRetry' }, { txt: '转人工补偿', act: 'alertManual' }] },
    { id: 'a3', icon: 'amber', kind: '销方走逃', title: '癸贸易有限公司列入经营异常名录', desc: '关联在池发票 1 张 ¥15,600（未入账）· 建议：暂缓付款、评估进项转出', actions: [{ txt: '转异常处置待办', act: 'alertTodo' }] },
    { id: 'a4', icon: 'amber', kind: '查验超限', title: '发票 2431…6677 官方查验排队超限', desc: '已标注「待复验」，异常票不放行；可异步重新查验', actions: [{ txt: '重新查验', act: 'alertReverify' }] },
    { id: 'a5', icon: 'gray', kind: '重复占用拦截', title: '发票 04418 00921 第 2 次提交已自动拦截', desc: '该票被报销单 BX-0982（在途）占用 · 提交人：陈静 · 12-19 14:08', actions: [{ txt: '查看占用单据', act: 'alertViewOcc' }] },
    { id: 'a6', icon: 'red', kind: '作废预警', title: '发票 04418 00873（辛印务 ¥1,100）开票方已作废', desc: '尚未入账 · 状态已同步锁定 · 原上传单据自动退回补正', actions: [{ txt: '标记已处理', act: 'alertDone' }] },
  ];
  const rules = {
    deadline: 15,
    levels: [
      { lv: 'L1', target: '经办人', trigger: '临期 3 天 / 到期当日', channel: '企业微信 + 站内信' },
      { lv: 'L2', target: '部门负责人', trigger: '逾期 1 天', channel: '企业微信 + 邮件' },
      { lv: 'L3', target: '分管领导', trigger: '逾期 15 天', channel: '企业微信 + 邮件' },
    ],
    freezeNote: '本期不启用「冻结新借款 / 预付」管控动作（口径确认 2026-12-19）。',
    dupRules: ['查重范围：全公司历史已入账 + 当前在途全部票据（2026 年起底账）', '预付 / 月结类：允许一票分次核销多张业务单，累计核销金额 = 票面总额后锁定', '报销类：一票一报，不允许分次核销', '唯一主键：数电票 20 位号码；传统票 = 发票代码 + 号码；铁路 / 航空 / 财政 / 境外票据按专用规则'],
    compliance: { buyerCheck: true, serialHint: true, fullDup: true, blacklist: ['烟酒及高档礼品', '与经营无关的个人消费', '超标准业务招待'] },
    sync: [
      { obj: '供应商主数据', time: '今日 08:00', state: '同步成功', cnt: '214 家', tag: 'tag-primary' },
      { obj: '员工 / 部门', time: '今日 08:00', state: '同步成功', cnt: '386 人 · 23 部门', tag: 'tag-primary' },
      { obj: '科目 / 成本中心', time: '今日 08:05', state: '同步成功', cnt: '148 科目', tag: 'tag-primary' },
      { obj: '金蝶云星空 API', time: '今日 08:05', state: '连通正常', cnt: '凭证 / 应付 / 预付回写', tag: 'tag-info' },
    ],
    audit: [
      { t: '12-19 15:42', c: '系统 · 凭证 记-…0087 回写失败，自动重试（2/5）' },
      { t: '12-19 14:08', c: '系统 · 拦截重复提交：发票 04418 00921（BX-0982 在途占用）' },
      { t: '12-19 11:30', c: '赵敏 · 调整催办升级级数 L3 触发条件：逾期 15 天 → 15 天（留痕）' },
      { t: '12-19 09:00', c: '系统 · 服务商接口到票 12 张，自动预审匹配 9 张、转人工 3 张' },
    ],
  };

  /* ---------- 员工侧（P4） ---------- */
  const wallet = [
    { inv: 'i1', ownTxt: '未占用', cls: '', note: '' },
    { inv: 'i9', ownTxt: '未占用', cls: '', note: '' },
    { inv: 'i2', ownTxt: '已被 BX-0982 占用（李四 · 在途）', cls: 'blocked', note: '查重占用，不可重复提交' },
    { inv: 'i8', ownTxt: '分次核销中 · 剩余可用 ¥6,000', cls: '', note: '预付 / 月结类允许分次核销' },
  ];
  const bizDocs = [
    { id: 'YF-2026-0317', label: 'YF-2026-0317 · 甲科技有限公司 · 预付 ¥12,000 · 设备采购', supplier: '甲科技有限公司', type: '预付' },
    { id: 'YF-2026-0333', label: 'YF-2026-0333 · 辛印务 · 预付 ¥2,300 · 会议材料', supplier: '辛印务', type: '预付' },
    { id: 'YF-2026-0321', label: 'YF-2026-0321 · 己物流运输 · 预付 ¥8,800 · 运输费', supplier: '己物流运输', type: '预付' },
    { id: 'BX-NEW', label: '新建报销单（员工垫付 · 后付款）', supplier: '', type: '报销' },
  ];
  const myProgress = [
    { no: 'YF-2026-0317', name: '甲科技 · 设备采购预付', amount: 12000, badge: 'tag-danger', badgeTxt: '逾期 12 天 · 待收票', steps: [
      { t: '已付款挂账', d: '11-22 付款 ¥12,000', st: 'done' },
      { t: '待收票', d: '期限 12-07 · 已升级催办', st: 'cur', bad: true },
      { t: '财务复核', d: '到票并校验后', st: '' },
      { t: '已核销结清', d: '回写 ERP 生成凭证', st: '' }] },
    { no: 'BX-0982', name: '业务招待费报销（李四）', amount: 3680, badge: 'tag-gray', badgeTxt: '审批中', steps: [
      { t: '提交配票', d: '12-12 校验通过', st: 'done' },
      { t: '审批中', d: '部门负责人已通过 · 财务复核中', st: 'cur' },
      { t: '待付款', d: '通过后回写 ERP', st: '' },
      { t: '已付款入账', d: '发票锁定', st: '' }] },
    { no: 'YF-2026-0265', name: '庚软件 · SaaS 年费预付（王芳）', amount: 15000, badge: 'tag-partner', badgeTxt: '部分收票 ¥9,000', steps: [
      { t: '已付款挂账', d: '09-28 付款 ¥15,000', st: 'done' },
      { t: '部分收票', d: '09-30 交票核销 ¥9,000', st: 'done' },
      { t: '待收票（余 ¥6,000）', d: '已升级分管领导', st: 'cur', bad: true },
      { t: '已核销结清', d: '累计核销 = 票面总额后锁定', st: '' }] },
  ];

  /* ---------- 发票小助手（P8） ---------- */
  const chatSeed = [
    { from: 'me', txt: '这张发票对应上次设备采购的预付', attach: 'PDF 发票 1 份 · 2431 2000 0001 2345 6789', time: '10:21' },
    { from: 'ai', txt: '已收到发票 2431 2000 0001 2345 6789。\n验真：通过 ｜ 查重：唯一 ｜ 购方抬头与税号无误。\n建议匹配预付单 YF-2026-0317（甲科技有限公司 · ¥12,000.00），票单金额一致。是否生成提单草稿？', basis: '匹配依据：供应商 + 金额 + 事由 · 建议 #A-2291（可追溯）', time: '10:21' },
    { from: 'me', txt: '好的，生成草稿，我再核对提交', time: '10:22' },
    { from: 'ai', txt: '草稿已生成：YF-2026-0317 票单关系预填完成，费用类型「设备购置」、成本中心「研发一部」。请到「员工提单配票」核对后提交；提交、审核通过等关键动作仍需人工确认。', time: '10:22' },
  ];
  const scnGroups = [
    { role: '经办人 / 员工', items: ['对话式交票', '要素预填', '进度问答', '催收应答', '提交前合规自查'] },
    { role: '应付 / 费用会计', items: ['审核辅助摘要', '异常处置引导', '月结匹配问答', '回写失败解释'] },
    { role: '财务主管 / 管理员', items: ['规则配置引导', '风险周报草稿'] },
    { role: '后台主动任务', items: ['到票预审与认领', '对话式分级催办', '归档辅助'] },
  ];

  return { TODAY, COMPANY, kpis, aging, reflux, todos, invoices, invoiceMeta, ledger, reviews, erpWritebackDemo, matchRows, alerts, rules, wallet, bizDocs, myProgress, chatSeed, scnGroups };
})();
