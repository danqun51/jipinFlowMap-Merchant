(() => {
  const STATUS_LABELS = { pending: '待审核', approved: '已通过', rejected: '未通过' };
  const STATUS_CLASSES = { pending: '', approved: ' is-reviewed is-approved', rejected: ' is-reviewed is-rejected' };
  const CLAIM_ENTRY_METHODS = ['进店扫码', '自动刷脸', '通过链接'];
  const MEMBER_TYPES = ['小程序会员', '手机号会员', '收银会员'];
  const MEMBER_LEVELS = ['初级会员', '普通会员', '一级会员', '二级会员', '三级会员', '四级会员', '五级会员'];
  const MEMBER_STORES = ['中心店', '河西店', '渠道店'];
  const PHONE_STATUSES = ['正常', '停机', '空号'];
  const MEMBER_LOCALITIES = ['正常会员', '本地会员', '外地会员', '周边会员', '外出会员'];
  const MEMBER_LEVEL_TONES = {
    '初级会员': 'is-level-initial',
    '普通会员': 'is-level-regular',
    '一级会员': 'is-level-active',
    '二级会员': 'is-level-active',
    '三级会员': 'is-level-active',
    '四级会员': 'is-level-active',
    '五级会员': 'is-level-active'
  };
  const memberLevelTone = level => MEMBER_LEVEL_TONES[level] || 'is-level-regular';
  const memberLevelMeaning = level => level === '初级会员' ? '无效会员' : level === '普通会员' ? '陌生会员' : MEMBER_LEVELS.includes(level) ? '有效会员' : '会员等级';
  function applySpecialExpiry(record, now = new Date()) {
    if (!record || record.status !== 'pending' || !record.effectiveDeadline) return false;
    const deadline = Date.parse(String(record.effectiveDeadline).replace(' ', 'T'));
    const current = typeof now?.getTime === 'function' ? now.getTime() : Date.parse(String(now).replace(' ', 'T'));
    if (!Number.isFinite(deadline) || !Number.isFinite(current) || current <= deadline) return false;
    record.status = 'rejected';
    record.systemRejected = true;
    record.autoReviewed = true;
    record.metricDone = false;
    if (record.paymentStatus === 'paid') record.paymentStatus = 'refunded';
    delete record.reviewer;
    record.reviewedAt = record.effectiveDeadline;
    record.rejectionReason = `生效日期已过（${String(record.effectiveDeadline).slice(0, 10)}），系统自动拒绝`;
    record.tags = [...new Set([...(record.tags || []).filter(tag => !['生效中', '待生效', '已结束'].includes(tag)), '已失效'])];
    if (record.facets?.effect) record.facets.effect = ['已失效'];
    return true;
  }
  const DEMO_ACTIVITY_CALL_AUDIO = 'data:audio/wav;base64,UklGRiQFAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAFAACAkZ+oqqWbjHtrXldXXWl5ipqlqqigkoFxYllWWmRzhJShqamjmIh3Z1xWWGBtfY6dp6qnnY59bWBYVlxnd4iYo6mpoZSEc2RaVllicYGSoKiqpZqKeWldV1dea3uMm6WqqJ+RgG9hWFZbZXSFlaKpqaOXh3ZmW1ZYYG5/j56nqqacjXxsX1dXXWh4iZmkqqigk4NyY1lWWWNyg5OgqKqkmYl4aF1XV19sfI2cpqqnno9/bmBYVltmdoeXo6mpopWFdGVbVlhhb4CRn6iqpZuMe2teV1ddaXmKmqWqqKCSgXFiWVZaZHOElKGpqaOYiHdnXFZYYG19jp2nqqedjn1tYFhWXGd3iJijqamhlIRzZFpWWWJxgZKgqKqlmop5aV1XV15re4ybpaqon5GAb2FYVltldIWVoqmpo5eHdmZbVlhgbn+PnqeqppyNfGxfV1ddaHiJmaSqqKCTg3JjWVZZY3KDk6CoqqSZiXhoXVdXX2x8jZymqqeej39uYFhWW2Z2h5ejqamilYV0ZVtWWGFvgJGfqKqlm4x7a15XV11peYqapaqooJKBcWJZVlpkc4SUoampo5iId2dcVlhgbX2Onaeqp52OfW1gWFZcZ3eImKOpqaGUhHNkWlZZYnGBkqCoqqWainlpXVdXXmt7jJulqqifkYBvYVhWW2V0hZWiqamjl4d2ZltWWGBuf4+ep6qmnI18bF9XV11oeImZpKqooJODcmNZVlljcoOToKiqpJmJeGhdV1dfbHyNnKaqp56Pf25gWFZbZnaHl6OpqaKVhXRlW1ZYYW+AkZ+oqqWbjHtrXldXXWl5ipqlqqigkoFxYllWWmRzhJShqamjmIh3Z1xWWGBtfY6dp6qnnY59bWBYVlxnd4iYo6mpoZSEc2RaVllicYGSoKiqpZqKeWldV1dea3uMm6WqqJ+RgG9hWFZbZXSFlaKpqaOXh3ZmW1ZYYG5/j56nqqacjXxsX1dXXWh4iZmkqqigk4NyY1lWWWNyg5OgqKqkmYl4aF1XV19sfI2cpqqnno9/bmBYVltmdoeXo6mpopWFdGVbVlhhb4CRn6iqpZuMe2teV1ddaXmKmqWqqKCSgXFiWVZaZHOElKGpqaOYiHdnXFZYYG19jp2nqqedjn1tYFhWXGd3iJijqamhlIRzZFpWWWJxgZKgqKqlmop5aV1XV15re4ybpaqon5GAb2FYVltldIWVoqmpo5eHdmZbVlhgbn+PnqeqppyNfGxfV1ddaHiJmaSqqKCTg3JjWVZZY3KDk6CoqqSZiXhoXVdXX2x8jZymqqeej39uYFhWW2Z2h5ejqamilYV0ZVtWWGFvgJGfqKqlm4x7a15XV11peYqapaqooJKBcWJZVlpkc4SUoampo5iId2dcVlhgbX2Onaeqp52OfW1gWFZcZ3eImKOpqaGUhHNkWlZZYnGBkqCoqqWainlpXVdXXmt7jJulqqifkYBvYVhWW2V0hZWiqamjl4d2ZltWWGBuf4+ep6qmnI18bF9XV11oeImZpKqooJODcmNZVlljcoOToKiqpJmJeGhdV1dfbHyNnKaqp56Pf25gWFZbZnaHl6OpqaKVhXRlW1ZYYW+AkZ+oqqWbjHtrXldXXWl5ipqlqqigkoFxYllWWmRzhJShqamjmIh3Z1xWWGBtfY6dp6qnnY59bWBYVlxnd4iYo6mpoZSEc2RaVllicYGSoA==';

  const configs = {
    '生日礼品审核': {
      key: 'birthday', kind: 'runtime-audit-birthday', icon: 'cake-slice', accent: 'birthday',
      title: '生日礼品审核', summaryTitle: '生日权益领取确认', summaryText: '集中处理生日礼品申请',
      requestName: '生日礼品申请', listTitle: '会员申请', searchPlaceholder: '搜索会员、手机号或生日礼品',
      quickTabs: [['all', '全部'], ['month', '本月生日'], ['today', '今日申请']],
      metricLabel: '成功领取人数', totalLabel: '生日礼品申请数量', metricUnit: '人', totalUnit: '单',
      filterTitle: '生日礼品筛选', filterText: '会员、生日和僵尸粉状态可组合多选',
      filters: [
        ['memberType', '会员类型', '同组选择任意一项即可匹配', ['小程序会员', '手机号会员', '收银会员']],
        ['level', '会员等级', '可同时选择多个等级', ['普通会员', '一级会员', '二级会员']],
        ['birthdayProgress', '生日进度', '按本年度生日是否已过筛选', ['未过生日', '已过生日']],
        ['calendar', '生日历法', '已过与未过生日均可区分阳历、阴历', ['阳历', '阴历']],
        ['activity', '僵尸粉状态', '按系统识别的会员活跃状态筛选', ['全部僵尸粉', '轻度僵尸粉', '深度僵尸粉', '重度僵尸粉']]
      ],
      checks: ['生日信息已登记完整', '领取入口属于进店扫码、自动刷脸或通过链接', '申请单号已生成'],
      detailsAction: '修改会员资料', detailsHint: '修改姓名、手机号、详细单位、会员门店和地址', detailsMode: 'profile', historyAction: '查看往年领取记录', foldTitle: '查看通话录音', recordingOnlyFold: true, supportsCalls: true, supportsMemberAlerts: true, supportsZombieAlerts: false, showPhoneStatus: false,
      emptyTitle: '暂无符合条件的生日礼品申请', emptyText: '可调整会员类型、会员等级或生日条件后重试。',
      records: [
        {
          id: 'BD-20260904-018', status: 'pending', metricDone: false, periods: ['month', 'today'],
          title: '生日专属护理礼', subtitle: '9月生日礼 · 中心店', productIcon: 'cake-slice',
          actorType: 'member', actor: '李女士', avatar: '李', phone: '181****9725', level: '一级会员', activity: '轻度僵尸粉', phoneStatus: '正常', followed: true, isNonLocal: false,
          tags: ['小程序会员', '一级会员'], storeLine: ['会员门店：中心店', '本次领取：中心店'],
          orderedAt: '2026-09-04 09:32:00', servicePerson: '陈宇', claimEntry: '进店扫码',
          lastCall: { channel: '人工坐席', result: '已接通', dialedAt: '2026-09-04 09:12:00', connectedAt: '2026-09-04 09:12:06', duration: '1分08秒', attempts: 2, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { memberType: ['小程序会员'], level: ['一级会员'], birthdayProgress: ['未过生日'], calendar: ['阳历'], claimEntry: ['进店扫码'] },
          decisionRows: [['生日', '阳历 · 1991年9月18日'], ['领取入口', '进店扫码', true]],
          detailRows: [['生日登记', '阳历 1991年9月18日'], ['领取有效期', '2026-09-01 至 2026-09-30'], ['历史领取', '2025-09-12 已领取1次'], ['礼品说明', '可通过进店扫码、自动刷脸或链接发起领取申请'], ['申请编号', 'BD-20260904-018']],
          description: '到店核对会员生日资料后，可领取生日专属护理礼一份。'
        },
        {
          id: 'BD-20260903-021', status: 'pending', metricDone: false, periods: ['month'],
          title: '水润生日礼盒', subtitle: '9月生日礼 · 河西店', productIcon: 'gift',
          actorType: 'member', actor: '王女士', avatar: '王', phone: '152****1101', level: '普通会员', activity: '深度僵尸粉', phoneStatus: '空号', followed: false, isNonLocal: true,
          tags: ['手机号会员', '普通会员'], storeLine: ['会员门店：中心店', '本次领取：河西店'],
          orderedAt: '2026-09-03 15:18:00', servicePerson: '高宇', claimEntry: '通过链接',
          lastCall: { channel: '智能呼叫', result: '空号', dialedAt: '2026-09-03 14:58:00', connectedAt: '', duration: '', attempts: 3, recordingUrl: '' },
          facets: { memberType: ['手机号会员'], level: ['普通会员'], birthdayProgress: ['未过生日'], calendar: ['阴历'], claimEntry: ['通过链接'] },
          decisionRows: [['生日', '阴历 · 八月初三'], ['领取入口', '通过链接', true]],
          detailRows: [['生日登记', '阴历 一九九四年八月初三'], ['领取有效期', '2026-09-01 至 2026-09-30'], ['历史领取', '近一年无生日礼领取记录'], ['礼品说明', '会员通过链接发起领取申请'], ['申请编号', 'BD-20260903-021']],
          description: '会员选择跨店领取，审核时需同时核对生日登记和往年领取记录。'
        },
        {
          id: 'BD-20260818-013', status: 'approved', metricDone: true, periods: [],
          title: '元气修护生日礼', subtitle: '8月生日礼 · 中心店', productIcon: 'sparkles',
          actorType: 'member', actor: '陈女士', avatar: '陈', phone: '136****5062', level: '二级会员', activity: '正常活跃', phoneStatus: '正常', followed: true, isNonLocal: false,
          tags: ['收银会员', '二级会员'], storeLine: ['会员门店：中心店', '领取门店：中心店'],
          orderedAt: '2026-08-18 10:32:00', autoReviewed: true, servicePerson: '陈宇', reviewedAt: '2026-08-18 10:48:00', claimEntry: '自动刷脸',
          lastCall: { channel: '智能呼叫', result: '已接通', dialedAt: '2026-08-18 09:45:00', connectedAt: '2026-08-18 09:45:05', duration: '1分26秒', attempts: 1, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { memberType: ['收银会员'], level: ['二级会员'], birthdayProgress: ['已过生日'], calendar: ['阳历'], claimEntry: ['自动刷脸'] },
          decisionRows: [['生日', '阳历 · 1989年8月22日'], ['领取入口', '自动刷脸', true]],
          detailRows: [['生日登记', '阳历 1989年8月22日'], ['领取有效期', '2026-08-01 至 2026-08-31'], ['历史领取', '2026-08-18 已领取1次'], ['礼品说明', '会员进店后通过自动刷脸发起领取申请'], ['申请编号', 'BD-20260818-013']],
          description: '申请已审核并完成领取，保留本次扫码领取记录。'
        },
        {
          id: 'BD-20260812-009', status: 'rejected', metricDone: false, periods: [],
          title: '生日焕亮体验礼', subtitle: '8月生日礼 · 河西店', productIcon: 'gift',
          actorType: 'member', actor: '赵女士', avatar: '赵', phone: '139****3228', level: '普通会员', activity: '重度僵尸粉', phoneStatus: '正常', followed: false, isNonLocal: false,
          tags: ['小程序会员', '普通会员'], storeLine: ['会员门店：河西店', '申请门店：河西店'],
          orderedAt: '2026-08-12 16:05:00', reviewer: '李木子', servicePerson: '高宇', reviewedAt: '2026-08-12 16:20:00', rejectionReason: '生日登记信息与会员资料不一致', claimEntry: '通过链接',
          lastCall: { channel: '人工坐席', result: '未接听', dialedAt: '2026-08-12 15:42:00', connectedAt: '', duration: '', attempts: 2, recordingUrl: '' },
          facets: { memberType: ['小程序会员'], level: ['普通会员'], birthdayProgress: ['已过生日'], calendar: ['阴历'], claimEntry: ['通过链接'] },
          decisionRows: [['生日', '阴历 · 七月初九'], ['领取入口', '通过链接', true], ['资料核验', '生日登记信息待重新核对']],
          detailRows: [['生日登记', '阴历 一九九六年七月初九'], ['领取有效期', '2026-08-01 至 2026-08-31'], ['历史领取', '2026-08-02 已领取1次'], ['礼品说明', '会员通过链接发起领取申请'], ['申请编号', 'BD-20260812-009']],
          description: '生日登记信息与会员资料不一致，需要重新核对后再提交。'
        }
      ]
    },
    '抽奖礼品审核': {
      key: 'lottery', kind: 'runtime-audit-lottery', icon: 'party-popper', accent: 'lottery',
      title: '抽奖礼品审核', summaryTitle: '中奖礼品领取确认', summaryText: '核验中奖资格与领取申请',
      requestName: '中奖礼品申请', listTitle: '中奖申请', searchPlaceholder: '搜索会员、奖品或抽奖编号',
      quickTabs: [['all', '全部'], ['unclaimed', '待领取'], ['claimed', '已领取']],
      metricLabel: '奖品已领取人数', totalLabel: '中奖礼品申请数量', metricUnit: '人', totalUnit: '单',
      filterTitle: '中奖礼品筛选', filterText: '只保留店员常用的奖项和会员等级',
      filters: [
        ['prize', '奖项', '同组选择任意一项即可匹配', ['一等奖', '二等奖', '三等奖']],
        ['level', '会员等级', '可同时选择多个会员等级', ['初级会员', '普通会员', '一级会员', '二级会员', '三级会员', '四级会员', '五级会员']]
      ],
      checks: ['中奖凭证与抽奖编号一致', '对应奖品库存仍然可用', '礼品领取期限仍然有效', '领取入口属于进店扫码、自动刷脸或通过链接', '申请单号已生成'],
      approveAction: '购买审核', approveDialogTitle: '购买审核确认', approveConfirmText: '确认购买审核', approveToast: '购买审核已通过', approveAlertText: '系统已识别以下异常状态，请确认后再完成购买审核。',
      detailsAction: '修改会员资料', detailsHint: '修改姓名、手机号、详细单位、会员门店和地址', detailsMode: 'profile', historyAction: '查看历史中奖记录', foldTitle: '查看通话录音', recordingOnlyFold: true, supportsCalls: true, supportsMemberAlerts: true, supportsZombieAlerts: true,
      emptyTitle: '暂无符合条件的中奖礼品申请', emptyText: '可调整奖项或会员等级后重试。',
      records: [
        {
          id: 'LT-20260904-026', purchaseAmount: 288, status: 'pending', metricDone: false, periods: ['unclaimed'],
          title: '一等奖 · 护肤礼盒', subtitle: '抽奖编号 QX-09261 · 河西店', productIcon: 'party-popper',
          actorType: 'member', actor: '赵先生', avatar: '赵', phone: '158****6612', level: '一级会员', phoneStatus: '正常', followed: false, isNonLocal: false, activity: '轻度僵尸粉',
          tags: ['手机号会员'], storeLine: ['会员门店：河西店', '领奖门店：河西店'],
          orderedAt: '2026-09-04 08:56:00', servicePerson: '陈宇', claimEntry: '进店扫码',
          lastCall: { channel: '人工坐席', result: '已接通', dialedAt: '2026-09-04 08:49:00', connectedAt: '2026-09-04 08:49:08', duration: '1分12秒', attempts: 1, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { prize: ['一等奖'], level: ['一级会员'], claimEntry: ['进店扫码'] },
          decisionRows: [['待领取时间', '2026-09-11 22:00'], ['领取入口', '进店扫码', true]],
          detailRows: [['奖项与奖品', '一等奖 · 臻选护肤礼盒'], ['抽奖编号', 'QX-09261'], ['库存状态', '河西店可用库存 3 份'], ['申请编号', 'LT-20260904-026']],
          description: '到店核对中奖凭证及会员手机号后领取，逾期未领视为放弃。'
        },
        {
          id: 'LT-20260903-019', status: 'approved', metricDone: true, periods: ['claimed'],
          title: '二等奖 · 水润护理礼', subtitle: '抽奖编号 HYR-08192 · 中心店', productIcon: 'gift',
          actorType: 'member', actor: '李女士', avatar: '李', phone: '181****9725', level: '一级会员', phoneStatus: '正常', followed: true, isNonLocal: false, activity: '正常活跃',
          tags: ['小程序会员'], storeLine: ['会员门店：中心店', '领奖门店：中心店'],
          orderedAt: '2026-09-03 11:20:00', autoReviewed: true, servicePerson: '陈宇', reviewedAt: '2026-09-03 11:28:00', claimEntry: '自动刷脸',
          lastCall: { channel: '智能呼叫', result: '已接通', dialedAt: '2026-09-03 11:02:00', connectedAt: '2026-09-03 11:02:06', duration: '52秒', attempts: 2, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { prize: ['二等奖'], level: ['一级会员'], claimEntry: ['自动刷脸'] },
          decisionRows: [['领取结果', '2026-09-04 已领取', true], ['领取入口', '自动刷脸', true]],
          detailRows: [['奖项与奖品', '二等奖 · 水润护理礼'], ['抽奖编号', 'HYR-08192'], ['领取时间', '2026-09-04 09:18:00'], ['申请编号', 'LT-20260903-019']],
          description: '中奖凭证已核验，奖品已由中心店完成核销领取。'
        },
        {
          id: 'LT-20260902-014', status: 'rejected', metricDone: false, periods: [],
          title: '三等奖 · 清洁体验装', subtitle: '抽奖编号 QX-09147 · 中心店', productIcon: 'package-open',
          actorType: 'member', actor: '王女士', avatar: '王', phone: '152****1101', level: '普通会员', phoneStatus: '空号', followed: false, isNonLocal: true, activity: '重度僵尸粉',
          tags: ['手机号会员'], storeLine: ['登记门店：中心店', '领奖门店：中心店'],
          orderedAt: '2026-09-02 14:06:00', reviewer: '李木子', servicePerson: '高宇', reviewedAt: '2026-09-02 14:15:00', rejectionReason: '中奖凭证与登记手机号不一致', claimEntry: '通过链接',
          lastCall: { channel: '智能呼叫', result: '未接听', dialedAt: '2026-09-02 14:10:00', connectedAt: '', duration: '', attempts: 2, recordingUrl: '' },
          facets: { prize: ['三等奖'], level: ['普通会员'], claimEntry: ['通过链接'] },
          decisionRows: [['待领取时间', '2026-09-09 22:00'], ['领取入口', '通过链接', true]],
          detailRows: [['奖项与奖品', '三等奖 · 清洁体验装'], ['抽奖编号', 'QX-09147'], ['登记号码', '与申请手机号不一致'], ['申请编号', 'LT-20260902-014']],
          description: '中奖手机号与申请资料不一致，需要会员重新提交有效凭证。'
        }
      ]
    },
    '预售审核': {
      key: 'presale', kind: 'runtime-audit-presale', icon: 'calendar-range', accent: 'presale',
      title: '预售审核', summaryTitle: '预售订单资格确认', summaryText: '核验预售商品、付款与预计到店信息',
      requestName: '预售订单申请', listTitle: '预售订单', searchPlaceholder: '搜索会员、预售商品或订单编号',
      quickTabs: [['all', '全部'], ['orderedToday', '今日下单'], ['reviewedToday', '今日审核']],
      metricLabel: '审核通过预售订单', totalLabel: '预售审核申请数量', metricUnit: '单', totalUnit: '单', revenueLabel: '预售付款总计', revenueUnit: '元', refundLabel: '预售退款总计', refundUnit: '元',
      filterTitle: '预售订单筛选', filterText: '商品、下单门店、付款状态和会员等级可组合多选',
      filters: [
        ['product', '预售商品', '同组选择任意一项即可匹配', ['焕肤护理预售卡', '水润修护疗程卡', '清洁护理套装']],
        ['orderStore', '下单门店', '可同时选择多个门店', ['中心店', '河西店', '渠道店']],
        ['payment', '付款状态', '按订金、全款或退款状态筛选', ['已付订金', '已付全款', '已退款']],
        ['level', '会员等级', '可同时选择多个会员等级', ['普通会员', '一级会员', '二级会员', '三级会员']]
      ],
      checks: ['预售商品与SKU一致', '付款价格与订单记录一致', '预计到店日期已明确', '申请单号已生成'],
      detailsAction: '修改会员资料', detailsHint: '修改姓名、手机号、详细单位、会员门店和地址', detailsMode: 'profile', historyAction: '查看历史预售记录', foldTitle: '预售与通话详情',
      timeLabel: '下单时间', supportsCalls: true, supportsMemberAlerts: true, supportsZombieAlerts: false, requiresClaimEntry: false,
      emptyTitle: '暂无符合条件的预售订单', emptyText: '可调整商品、门店、付款状态或会员等级后重试。',
      records: [
        {
          id: 'PS-20260909-031', purchaseAmount: 180, status: 'pending', metricDone: false, periods: ['orderedToday'],
          title: '焕肤护理预售卡', subtitle: '预售价 ¥399 · 已付订金 ¥99', productIcon: 'calendar-range',
          actorType: 'member', actor: '王女士', avatar: '王', phone: '152****1101', level: '普通会员', activity: '正常活跃', phoneStatus: '空号', followed: false, isNonLocal: true,
          tags: ['手机号会员'], storeLine: ['会员门店：中心店', '下单门店：河西店'],
          orderedAt: '2026-09-09 09:36:00', paidPrice: '¥99.00', paidAmount: 99, paymentStatus: 'paid', paymentChannel: '微信支付', refundRequiresInStore: true,
          lastCall: { channel: '人工坐席', result: '空号', dialedAt: '2026-09-09 09:18:00', connectedAt: '', duration: '', attempts: 2, recordingUrl: '' },
          facets: { product: ['焕肤护理预售卡'], orderStore: ['河西店'], payment: ['已付订金'], memberType: ['手机号会员'], level: ['普通会员'] },
          decisionRows: [['付款价格', '¥99.00', true], ['付款方式', '微信支付'], ['预计到店', '2026-09-15'], ['付款状态', '已付订金']],
          detailRows: [['商品 / SKU', '焕肤护理预售卡 · PS-HF-0399'], ['预售数量', '1份'], ['尾款待付', '¥300.00'], ['申请编号', 'PS-20260909-031']],
          description: '会员已支付订金，审核时确认预售商品、付款记录和预计到店日期。'
        },
        {
          id: 'PS-20260908-026', status: 'approved', metricDone: true, periods: ['reviewedToday'],
          title: '水润修护疗程卡', subtitle: '预售价 ¥699 · 已付全款 ¥699', productIcon: 'badge-check',
          actorType: 'member', actor: '李女士', avatar: '李', phone: '181****9725', level: '二级会员', activity: '正常活跃', phoneStatus: '正常', followed: true, isNonLocal: false,
          tags: ['小程序会员'], storeLine: ['会员门店：中心店', '下单门店：中心店'],
          orderedAt: '2026-09-08 15:22:00', paidPrice: '¥699.00', paidAmount: 699, paymentStatus: 'paid', paymentChannel: '微信支付', refundRequiresInStore: true, reviewer: '李木子', reviewedAt: '2026-09-09 08:48:00',
          lastCall: { channel: '智能呼叫', result: '已接通', dialedAt: '2026-09-08 15:06:00', connectedAt: '2026-09-08 15:06:06', duration: '56秒', attempts: 1, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { product: ['水润修护疗程卡'], orderStore: ['中心店'], payment: ['已付全款'], memberType: ['小程序会员'], level: ['二级会员'] },
          decisionRows: [['付款价格', '¥699.00', true], ['付款方式', '微信支付'], ['预计到店', '2026-09-18'], ['付款状态', '已付全款']],
          detailRows: [['商品 / SKU', '水润修护疗程卡 · PS-SR-0699'], ['预售数量', '1份'], ['尾款待付', '¥0.00'], ['申请编号', 'PS-20260908-026']],
          description: '付款记录与预售订单一致，已完成审核并保留处理记录。'
        },
        {
          id: 'PS-20260907-018', status: 'rejected', metricDone: false, periods: [],
          title: '清洁护理套装', subtitle: '预售价 ¥259 · 已退款 ¥59', productIcon: 'package-open',
          actorType: 'member', actor: '陈女士', avatar: '陈', phone: '139****3228', level: '一级会员', activity: '轻度僵尸粉', phoneStatus: '停机', followed: true, isNonLocal: false,
          tags: ['收银会员'], storeLine: ['会员门店：渠道店', '下单门店：渠道店'],
          orderedAt: '2026-09-07 13:42:00', paidPrice: '¥59.00', paidAmount: 59, paymentStatus: 'refunded', paymentChannel: '微信支付', refundRequiresInStore: true, refundStatus: '退款成功', refundAmount: 59, refundMethod: '原路退回微信零钱', refundOperator: '陈宇', refundedAt: '2026-09-07 14:12:00', reviewer: '陈宇', reviewedAt: '2026-09-07 14:05:00', rejectionReason: '顾客到店申请退款，已原路退回微信零钱', hasPushHistory: false,
          lastCall: { channel: '人工坐席', result: '停机', dialedAt: '2026-09-07 13:50:00', connectedAt: '', duration: '', attempts: 2, recordingUrl: '' },
          facets: { product: ['清洁护理套装'], orderStore: ['渠道店'], payment: ['已退款'], memberType: ['收银会员'], level: ['一级会员'] },
          decisionRows: [['付款价格', '¥59.00', true], ['付款方式', '微信支付'], ['预计到店', '2026-09-16'], ['付款状态', '已退款']],
          detailRows: [['商品 / SKU', '清洁护理套装 · PS-CL-0259'], ['预售数量', '1份'], ['申请编号', 'PS-20260907-018']],
          description: '顾客本人到店申请取消预售订单，店员核对后已完成原路退款。'
        }
      ]
    },
    '特价审核': {
      key: 'special', kind: 'runtime-audit-special', icon: 'badge-percent', accent: 'special',
      title: '特价审核', summaryTitle: '特价活动发布审核', summaryText: '核验商品价格与活动范围',
      requestName: '特价活动申请', listTitle: '活动申请', searchPlaceholder: '搜索商品、活动、门店或提交人',
      quickTabs: [['all', '全部'], ['orderedToday', '今日下单'], ['reviewedToday', '今日审核']],
      metricLabel: '审核通过特价申请', totalLabel: '特价审核申请数量', metricUnit: '项', totalUnit: '单', revenueLabel: '特价付款总计', revenueUnit: '元',
      filterTitle: '特价活动筛选', filterText: '门店、品类和活动状态可组合多选',
      filters: [
        ['store', '申请门店', '可同时选择多个门店', ['中心店', '河西店', '渠道店']],
        ['category', '商品品类', '同组选择任意一项即可匹配', ['护理服务', '护肤商品', '清洁商品']],
        ['effect', '活动状态', '按当前生效状态筛选', ['待生效', '已结束', '已失效']]
      ],
      checks: ['原价、特价和折扣计算无误', '付款价格与实际成交记录一致', '适用门店已明确', '领取入口属于进店扫码、自动刷脸或通过链接', '申请单号已生成'],
      detailsAction: '修改会员资料', detailsHint: '修改姓名、手机号、详细单位、会员门店和地址', detailsMode: 'profile', historyAction: '查看门店特价记录', foldTitle: '通话详情', supportsCalls: true, supportsMemberAlerts: true, supportsZombieAlerts: false,
      emptyTitle: '暂无符合条件的特价申请', emptyText: '可调整门店、商品品类或活动状态后重试。',
      records: [
        {
          id: 'SP-20260904-033', status: 'pending', metricDone: false, periods: ['orderedToday'],
          title: '今日特价 · 清洁护理', subtitle: '原价 ¥168 → 特价 ¥99 · 5.9折', productIcon: 'badge-percent',
          actorType: 'store', actor: '河西分店', avatar: '店', phone: '', level: '提交人：陈宇', phoneStatus: '空号', followed: false, activity: '正常活跃',
          memberProfile: { actor: '陈女士', phone: '139****3228', memberType: '小程序会员', level: '初级会员', memberStore: '河西店', phoneStatus: '空号', followed: false, isNonLocal: true, activity: '正常活跃' },
          tags: ['护理服务', '待生效'], storeLine: ['适用门店：河西店', '提交人：陈宇'],
          orderedAt: '2026-09-04 09:06:00', paidPrice: '¥99.00', paidAmount: 99, paymentStatus: 'paid', servicePerson: '', claimEntry: '通过链接',
          lastCall: { channel: '人工坐席', result: '空号', dialedAt: '2026-09-04 08:52:00', connectedAt: '', duration: '', attempts: 2, recordingUrl: '' },
          facets: { store: ['河西店'], category: ['护理服务'], effect: ['待生效'], claimEntry: ['通过链接'] },
          decisionRows: [['付款价格', '¥99.00', true], ['领取入口', '通过链接', true]],
          detailRows: [['申请编号', 'SP-20260904-033']],
          description: '门店提交特价申请，审核通过后按当前价格配置生效。'
        },
        {
          id: 'SP-20260903-028', status: 'rejected', metricDone: false, systemRejected: true, periods: ['reviewedToday'],
          title: '焕肤护理套餐', subtitle: '原价 ¥299 → 特价 ¥199 · 6.7折', productIcon: 'sparkles',
          actorType: 'store', actor: '中心店', avatar: '店', phone: '', level: '提交人：李木子', phoneStatus: '正常', followed: true, activity: '正常活跃',
          memberProfile: { actor: '李女士', phone: '181****9725', memberType: '收银会员', level: '二级会员', memberStore: '中心店', phoneStatus: '正常', followed: true, isNonLocal: false, activity: '正常活跃' },
          tags: ['护理服务', '已失效'], storeLine: ['适用门店：中心店、河西店', '提交人：李木子'],
          orderedAt: '2026-09-03 16:30:00', paidPrice: '¥199.00', paidAmount: 199, paymentStatus: 'refunded', effectiveDeadline: '2026-09-03 17:00:00', autoReviewed: true, reviewedAt: '2026-09-03 17:00:00', rejectionReason: '生效日期已过（2026-09-03），系统自动拒绝', claimEntry: '自动刷脸',
          lastCall: { channel: '智能呼叫', result: '已接通', dialedAt: '2026-09-03 16:12:00', connectedAt: '2026-09-03 16:12:06', duration: '48秒', attempts: 1, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { store: ['中心店'], category: ['护理服务'], effect: ['已失效'], claimEntry: ['自动刷脸'] },
          decisionRows: [['付款价格', '¥199.00', true], ['领取入口', '自动刷脸', true]],
          detailRows: [['申请编号', 'SP-20260903-028']],
          description: '申请未在生效日期前完成审核，系统已自动拒绝，无需人工处理。'
        },
        {
          id: 'SP-20260901-017', status: 'rejected', metricDone: false, periods: [],
          title: '补水面膜组合装', subtitle: '原价 ¥198 → 特价 ¥79 · 4.0折', productIcon: 'package-open',
          actorType: 'store', actor: '渠道店', avatar: '店', phone: '', level: '提交人：王强', phoneStatus: '正常', followed: false, activity: '正常活跃',
          memberProfile: { actor: '王女士', phone: '152****1101', memberType: '手机号会员', level: '普通会员', memberStore: '渠道店', phoneStatus: '正常', followed: false, isNonLocal: false, activity: '正常活跃' },
          tags: ['护肤商品', '待生效'], storeLine: ['适用门店：渠道店', '提交人：王强'],
          orderedAt: '2026-09-01 13:42:00', paidPrice: '¥79.00', paidAmount: 79, paymentStatus: 'refunded', reviewer: '李木子', reviewedAt: '2026-09-01 14:12:00', rejectionReason: '折扣低于活动审批下限，且未填写补充说明', claimEntry: '进店扫码',
          lastCall: { channel: '人工坐席', result: '已接通', dialedAt: '2026-09-01 13:18:00', connectedAt: '2026-09-01 13:18:07', duration: '1分03秒', attempts: 2, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO },
          facets: { store: ['渠道店'], category: ['护肤商品'], effect: ['待生效'], claimEntry: ['进店扫码'] },
          decisionRows: [['付款价格', '¥79.00', true], ['领取入口', '进店扫码', true]],
          detailRows: [['申请编号', 'SP-20260901-017']],
          description: '申请折扣低于规则下限，且未填写补充说明。'
        }
      ]
    },
    '晒图审核': {
      key: 'photo', kind: 'runtime-audit-photo', icon: 'image', accent: 'photo',
      title: '晒图审核', summaryTitle: '会员晒图内容审核', summaryText: '核验晒图位置、内容与关联项目',
      requestName: '晒图申请', listTitle: '晒图申请', searchPlaceholder: '搜索会员、晒图位置、产品或项目',
      quickTabs: [['all', '全部'], ['today', '今日晒图'], ['reviewedToday', '今日审核']],
      metricLabel: '审核通过晒图', totalLabel: '晒图申请数量', metricUnit: '条', totalUnit: '单',
      filterTitle: '晒图申请筛选', filterText: '晒图位置、内容类型和会员条件可组合多选',
      filters: [
        ['shareChannel', '晒图位置', '顾客提交申请时选择的发布位置', ['朋友圈', '微信群', '抖音']],
        ['subjectType', '内容类型', '区分产品晒图和项目晒图', ['产品', '项目']],
        ['memberType', '会员类型', '按会员来源筛选晒图申请', ['小程序会员', '手机号会员', '收银会员']]
      ],
      checks: ['晒图位置已明确', '产品或项目文字描述已填写', '晒图内容与文字描述一致', '申请单号已生成'],
      detailsAction: '修改会员资料', detailsHint: '修改姓名、手机号、详细单位、会员门店和地址', detailsMode: 'profile', historyAction: '查看历史晒图记录', foldTitle: '晒图申请详情',
      timeLabel: '晒图时间', supportsContact: false, showPhoneStatus: false, supportsCalls: false, supportsMemberAlerts: false, requiresClaimEntry: false,
      emptyTitle: '暂无符合条件的晒图申请', emptyText: '可调整晒图位置、内容类型或会员条件后重试。',
      records: [
        {
          id: 'ST-20260906-015', status: 'pending', metricDone: false, periods: ['today'],
          title: '晒图凭证已提交', subtitle: '2张图片 · 等待内容审核', productIcon: 'images',
          actorType: 'member', actor: '周女士', avatar: '周', phone: '158****6612', level: '一级会员', phoneStatus: '正常', isNonLocal: false,
          tags: ['小程序会员'], storeLine: ['会员门店：河西店', '关联门店：河西店'],
          orderedAt: '2026-09-06 13:42:00',
          facets: { shareChannel: ['朋友圈'], subjectType: ['项目'], memberType: ['小程序会员'] },
          decisionRows: [['晒图位置', '朋友圈', true], ['产品 / 项目', '深层清洁护理'], ['文字描述', '护理完成后皮肤很清爽，服务体验很好']],
          detailRows: [['晒图凭证', '已上传2张图片'], ['晒图账号', '微信昵称：小周'], ['关联门店', '河西店'], ['申请编号', 'ST-20260906-015']],
          description: '核对朋友圈晒图凭证、关联护理项目及会员填写的文字描述。'
        },
        {
          id: 'ST-20260906-011', status: 'approved', metricDone: true, periods: ['today', 'reviewedToday'],
          title: '晒图凭证已提交', subtitle: '1张图片 · 审核已通过', productIcon: 'image-check',
          actorType: 'member', actor: '李女士', avatar: '李', phone: '181****9725', level: '二级会员', phoneStatus: '正常', isNonLocal: false,
          tags: ['收银会员'], storeLine: ['会员门店：中心店', '关联门店：中心店'],
          orderedAt: '2026-09-06 10:26:00', reviewer: '陈宇', reviewedAt: '2026-09-06 10:41:00',
          facets: { shareChannel: ['微信群'], subjectType: ['产品'], memberType: ['收银会员'] },
          decisionRows: [['晒图位置', '微信群', true], ['产品 / 项目', '水润修护面膜'], ['文字描述', '面膜补水效果很好，使用后皮肤更细腻']],
          detailRows: [['晒图凭证', '已上传1张图片'], ['晒图账号', '微信群昵称：木子'], ['关联门店', '中心店'], ['申请编号', 'ST-20260906-011']],
          description: '晒图位置、产品信息和文字描述均已核验通过。'
        },
        {
          id: 'ST-20260905-008', status: 'rejected', metricDone: false, periods: ['reviewedToday'],
          title: '晒图凭证已提交', subtitle: '1条视频截图 · 审核未通过', productIcon: 'image-off',
          actorType: 'member', actor: '王女士', avatar: '王', phone: '152****1101', level: '普通会员', phoneStatus: '停机', isNonLocal: true,
          tags: ['手机号会员'], storeLine: ['会员门店：渠道店', '关联门店：渠道店'],
          orderedAt: '2026-09-05 18:16:00', reviewer: '高宇', reviewedAt: '2026-09-06 09:08:00', rejectionReason: '文字描述与晒图中的项目内容不一致',
          facets: { shareChannel: ['抖音'], subjectType: ['项目'], memberType: ['手机号会员'] },
          decisionRows: [['晒图位置', '抖音', true], ['产品 / 项目', '焕肤护理体验'], ['文字描述', '体验了门店补水护理项目']],
          detailRows: [['晒图凭证', '已上传1条视频截图'], ['晒图账号', '抖音号：W1521'], ['关联门店', '渠道店'], ['申请编号', 'ST-20260905-008']],
          description: '晒图画面中的项目与顾客填写的文字描述不一致。'
        }
      ]
    }
  };

  const professionalMenus = {
    birthday: {
      subtitle: '生日礼品申请 · 按维度快速进入',
      advancedText: '生日进度＋阳历/阴历＋僵尸粉状态＋会员条件，自由组合',
      note: '各入口进入独立查询页，可继续叠加会员等级等条件缩小范围。',
      tiles: [
        ['birthdayMonth', '按生日月份查询', 'calendar-range', '先选择阳历或阴历，再选择对应月份', 'birthdayMonth', '生日月份'],
        ['birthdayProgress', '按生日进度查询', 'calendar-check', '已过与未过生日，并可区分阳历、阴历', 'facet:birthdayProgress', '生日进度'],
        ['calendar', '按阳历 / 阴历查询', 'calendar-days', '阳历即新历，可多选组合', 'facet:calendar', '生日历法'],
        ['memberType', '按会员类型查询', 'contact-round', '小程序、手机号、收银会员', 'facet:memberType', '会员类型'],
        ['level', '按会员等级查询', 'badge-check', '多个会员等级可组合', 'facet:level', '会员等级'],
        ['activity', '按僵尸粉状态查询', 'users-round', '全部僵尸粉及轻度、深度、重度可选', 'activity', '僵尸粉状态'],
        ['claimEntry', '按领取入口查询', 'scan-line', '进店扫码、自动刷脸或通过链接', 'facet:claimEntry', '领取入口'],
        ['claimStore', '按领取门店查询', 'store', '查看各门店生日礼申请', 'claimStore', '领取门店'],
        ['reviewer', '按审核人查询', 'clipboard-check', '处理生日礼审核的人', 'reviewer', '审核人'],
        ['service', '按服务人员查询', 'scan-line', '引导会员领取的人', 'servicePerson', '服务人员']
      ]
    },
    lottery: {
      subtitle: '中奖礼品申请 · 按维度快速进入',
      advancedText: '奖项＋领取状态＋会员条件，自由组合',
      note: '各入口进入独立查询页，可继续叠加奖项、会员等级等条件缩小范围。',
      tiles: [
        ['activityHistory', '历史抽奖活动记录', 'archive', '查看到期后自动结束的历年活动', '', ''],
        ['inventory', '奖品库存查询', 'package-search', '查看各门店奖品可用与占用库存', '', ''],
        ['prize', '按奖项查询', 'gift', '一、二、三等奖可多选', 'facet:prize', '奖项'],
        ['claimStatus', '按领取状态查询', 'package-check', '待领取、已领取或不可领取', 'claimStatus', '领取状态'],
        ['claimStore', '按领奖门店查询', 'store', '查看各门店领奖申请', 'claimStore', '领奖门店'],
        ['reviewer', '按审核人查询', 'clipboard-check', '处理中奖申请审核的人', 'reviewer', '审核人'],
        ['service', '按服务人员查询', 'scan-line', '引导会员领奖的人', 'servicePerson', '服务人员'],
        ['level', '按会员等级查询', 'badge-check', '多个会员等级可组合', 'level', '会员等级']
      ]
    },
    presale: {
      subtitle: '预售订单申请 · 按维度快速进入',
      advancedText: '预售商品＋下单门店＋付款状态＋会员条件，自由组合',
      note: '各入口进入独立查询页，可继续叠加商品、门店和会员条件缩小范围。',
      tiles: [
        ['product', '按预售商品查询', 'package-search', '查看不同预售商品订单', 'facet:product', '预售商品'],
        ['orderStore', '按下单门店查询', 'store', '查看各门店预售订单', 'facet:orderStore', '下单门店'],
        ['payment', '按付款状态查询', 'wallet-cards', '订金、全款或退款状态', 'facet:payment', '付款状态'],
        ['memberType', '按会员类型查询', 'contact-round', '小程序、手机号或收银会员', 'facet:memberType', '会员类型'],
        ['level', '按会员等级查询', 'badge-check', '多个会员等级可组合', 'facet:level', '会员等级'],
        ['reviewer', '按审核人查询', 'clipboard-check', '处理预售订单审核的人', 'reviewer', '审核人']
      ]
    },
    special: {
      subtitle: '特价活动申请 · 按维度快速进入',
      advancedText: '门店＋商品品类＋价格折扣＋日期状态，自由组合',
      note: '各入口进入独立查询页，可继续叠加门店、品类和日期状态缩小范围。',
      tiles: [
        ['applyStore', '按申请门店查询', 'store', '查看各门店提交的申请', 'facet:store', '申请门店'],
        ['scopeStore', '按适用门店查询', 'map-pinned', '定位活动实际生效门店', 'applicableStore', '适用门店'],
        ['category', '按商品品类查询', 'package-search', '护理服务与商品可多选', 'facet:category', '商品品类'],
        ['discount', '按折扣区间查询', 'badge-percent', '按活动折扣范围筛选', 'discountBand', '折扣区间'],
        ['effect', '按日期状态查询', 'activity', '待生效、已结束或已失效', 'facet:effect', '日期状态'],
        ['submitter', '按提交人查询', 'user-round', '查看人员提交的特价申请', 'submitter', '提交人'],
        ['reviewer', '按审核人查询', 'clipboard-check', '处理特价申请审核的人', 'reviewer', '审核人']
      ]
    },
    photo: {
      subtitle: '晒图申请 · 按维度快速进入',
      advancedText: '晒图位置＋内容类型＋会员条件＋审核人，自由组合',
      note: '晒图申请不包含领取方式或通话流程，可直接按内容与审核信息查询。',
      tiles: [
        ['shareChannel', '按晒图位置查询', 'share-2', '朋友圈、微信群或抖音', 'facet:shareChannel', '晒图位置'],
        ['subjectType', '按内容类型查询', 'package-search', '产品晒图或项目晒图', 'facet:subjectType', '内容类型'],
        ['memberType', '按会员类型查询', 'contact-round', '小程序、手机号或收银会员', 'facet:memberType', '会员类型'],
        ['level', '按会员等级查询', 'badge-check', '多个会员等级可组合', 'level', '会员等级'],
        ['reviewer', '按审核人查询', 'clipboard-check', '处理晒图申请审核的人', 'reviewer', '审核人']
      ]
    }
  };
  const professionalSettingMenus = {
    birthday: ['生日礼品设置', 'cake-slice', '修改生日权益、适用会员与领取规则'],
    lottery: ['抽奖活动设置', 'trophy', '修改奖品、抽奖规则、适用门店与活动时间'],
    presale: ['预售产品设置', 'calendar-range', '修改预售产品、价格、门店与时间'],
    special: ['今日特价设置', 'badge-percent', '修改特价商品、价格、门店与有效期'],
    photo: ['晒图审核设置', 'image', '修改晒图范围、奖励规则与审核标准']
  };

  const lotteryActivityHistory = [
    { id: 'LA-2026-02', title: '2026年第2期到店抽奖', period: '2026-06-01 至 2026-06-30', endedAt: '2026-07-01 00:00', participants: 486, winners: 38, claimed: 35 },
    { id: 'LA-2026-01', title: '2026年第1期到店抽奖', period: '2026-01-08 至 2026-02-08', endedAt: '2026-02-09 00:00', participants: 392, winners: 32, claimed: 29 },
    { id: 'LA-2025-02', title: '2025年第2期到店抽奖', period: '2025-08-10 至 2025-09-10', endedAt: '2025-09-11 00:00', participants: 451, winners: 36, claimed: 33 },
    { id: 'LA-2025-01', title: '2025年第1期到店抽奖', period: '2025-03-05 至 2025-04-05', endedAt: '2025-04-06 00:00', participants: 367, winners: 30, claimed: 27 },
    { id: 'LA-2024-02', title: '2024年第2期到店抽奖', period: '2024-09-12 至 2024-10-12', endedAt: '2024-10-13 00:00', participants: 419, winners: 34, claimed: 31 },
    { id: 'LA-2024-01', title: '2024年第1期到店抽奖', period: '2024-02-18 至 2024-03-18', endedAt: '2024-03-19 00:00', participants: 328, winners: 28, claimed: 25 },
    { id: 'LA-2023-02', title: '2023年第2期到店抽奖', period: '2023-07-06 至 2023-08-06', endedAt: '2023-08-07 00:00', participants: 305, winners: 26, claimed: 24 },
    { id: 'LA-2023-01', title: '2023年第1期到店抽奖', period: '2023-01-10 至 2023-02-10', endedAt: '2023-02-11 00:00', participants: 274, winners: 24, claimed: 21 },
    { id: 'LA-2022-02', title: '2022年第2期到店抽奖', period: '2022-08-15 至 2022-09-15', endedAt: '2022-09-16 00:00', participants: 238, winners: 20, claimed: 18 },
    { id: 'LA-2022-01', title: '2022年第1期到店抽奖', period: '2022-02-12 至 2022-03-12', endedAt: '2022-03-13 00:00', participants: 196, winners: 18, claimed: 16 }
  ];

  function lotteryHistoryPreviewRecords(activity) {
    const activityIndex = Math.max(0, lotteryActivityHistory.findIndex(item => item.id === activity.id));
    const people = [
      ['赵先生', '赵', '158****6612', '一级会员', '手机号会员', '河西店'],
      ['李女士', '李', '181****9725', '普通会员', '小程序会员', '中心店'],
      ['王女士', '王', '152****1101', '二级会员', '小程序会员', '河西店'],
      ['刘先生', '刘', '136****5062', '初级会员', '收银会员', '中心店'],
      ['陈女士', '陈', '139****3228', '三级会员', '手机号会员', '河西店'],
      ['周先生', '周', '137****8916', '普通会员', '小程序会员', '中心店']
    ];
    const personAt = offset => people[(activityIndex + offset) % people.length];
    const endDate = activity.period.split(' 至 ')[1] || activity.endedAt.slice(0, 10);
    const winner = (offset, tier, prize, claimed, time) => {
      const [actor, avatar, phone, level, memberType, store] = personAt(offset);
      return { id: `${activity.id}-W${String(offset + 1).padStart(3, '0')}`, actor, avatar, phone, level, memberType, store, tier, prize, claimed, recordedAt: `${endDate} ${time}`, lotteryId: `${activity.id.replace('LA-', 'QX-')}-${String(offset + 1).padStart(3, '0')}` };
    };
    const undrawn = (offset, time) => {
      const [actor, avatar, phone, level, memberType, store] = personAt(offset + 3);
      return { id: `${activity.id}-U${String(offset + 1).padStart(3, '0')}`, actor, avatar, phone, level, memberType, store, recordedAt: `${endDate} ${time}` };
    };
    return {
      winners: [winner(0, '一等奖', '臻选护肤礼盒', true, '10:18:00'), winner(1, '二等奖', '水润护理礼', true, '11:26:00'), winner(2, '三等奖', '清洁体验装', false, '14:42:00')],
      undrawn: [undrawn(0, '09:12:00'), undrawn(1, '09:35:00'), undrawn(2, '10:08:00')]
    };
  }

  const lotteryInventoryRecords = [
    { id: 'INV-HF-001', prize: '臻选护肤礼盒', tier: '一等奖', sku: 'LP-1001', store: '河西店', total: 8, reserved: 2, claimed: 3, available: 3, updatedAt: '2026-09-05 12:10:00' },
    { id: 'INV-HF-002', prize: '臻选护肤礼盒', tier: '一等奖', sku: 'LP-1001', store: '中心店', total: 6, reserved: 2, claimed: 3, available: 1, updatedAt: '2026-09-05 12:08:00' },
    { id: 'INV-SR-001', prize: '水润护理礼', tier: '二等奖', sku: 'LP-2001', store: '中心店', total: 10, reserved: 1, claimed: 7, available: 2, updatedAt: '2026-09-05 12:06:00' },
    { id: 'INV-SR-002', prize: '水润护理礼', tier: '二等奖', sku: 'LP-2001', store: '河西店', total: 8, reserved: 0, claimed: 8, available: 0, updatedAt: '2026-09-05 12:04:00' },
    { id: 'INV-QJ-001', prize: '清洁体验装', tier: '三等奖', sku: 'LP-3001', store: '中心店', total: 30, reserved: 4, claimed: 18, available: 8, updatedAt: '2026-09-05 12:02:00' },
    { id: 'INV-QJ-002', prize: '清洁体验装', tier: '三等奖', sku: 'LP-3001', store: '河西店', total: 24, reserved: 3, claimed: 15, available: 6, updatedAt: '2026-09-05 12:00:00' }
  ];
  const lotteryUndrawnRecords = [
    {
      id: 'LU-20260905-001', actor: '王女士', avatar: '王', phone: '152****1101', level: '普通会员', memberType: '小程序会员', memberStore: '河西店', joinedAt: '2026-09-05 08:36:12', phoneStatus: '正常', followed: true, isNonLocal: false, activity: '正常活跃', activityTitle: '2026年第2期到店抽奖',
      lastCall: { channel: '人工坐席', result: '已接通', dialedAt: '2026-09-05 09:18:00', connectedAt: '2026-09-05 09:18:07', duration: '48秒', attempts: 2, recordingUrl: DEMO_ACTIVITY_CALL_AUDIO }
    },
    {
      id: 'LU-20260905-002', actor: '刘先生', avatar: '刘', phone: '136****5062', level: '二级会员', memberType: '手机号会员', memberStore: '中心店', joinedAt: '2026-09-05 08:42:35', phoneStatus: '正常', followed: false, isNonLocal: true, activity: '轻度僵尸粉', activityTitle: '2026年第2期到店抽奖',
      lastCall: { channel: '智能呼叫', result: '未接听', dialedAt: '2026-09-05 10:06:00', connectedAt: '', duration: '', attempts: 3, recordingUrl: '' }
    },
    {
      id: 'LU-20260905-003', actor: '陈女士', avatar: '陈', phone: '139****3228', level: '初级会员', memberType: '收银会员', memberStore: '河西店', joinedAt: '2026-09-05 09:05:18', phoneStatus: '正常', followed: true, isNonLocal: false, activity: '正常活跃', activityTitle: '2026年第2期到店抽奖',
      lastCall: { channel: '', result: '', dialedAt: '', connectedAt: '', duration: '', attempts: 0, recordingUrl: '' }
    },
    {
      id: 'LU-20260905-004', actor: '周先生', avatar: '周', phone: '158****6612', level: '一级会员', memberType: '小程序会员', memberStore: '中心店', joinedAt: '2026-09-05 09:28:46', phoneStatus: '空号', followed: false, isNonLocal: false, activity: '重度僵尸粉', activityTitle: '2026年第2期到店抽奖',
      lastCall: { channel: '人工坐席', result: '空号', dialedAt: '2026-09-05 09:40:00', connectedAt: '', duration: '', attempts: 1, recordingUrl: '' }
    }
  ];
  const activityServicePeople = ['陈宇', '李木子', '高宇', '王强'];
  const cloneConfigRecords = config => config.records.map((record, index) => ({ ...record, servicePerson: record.servicePerson || activityServicePeople[index % activityServicePeople.length], servicePersonHistory: (record.servicePersonHistory || []).map(item => ({ ...item })), periods: [...record.periods], tags: [...record.tags], memberProfile: record.memberProfile ? { ...record.memberProfile } : undefined, lastCall: record.lastCall ? { ...record.lastCall } : null, facets: Object.fromEntries(Object.entries(record.facets).map(([key, value]) => [key, [...value]])), decisionRows: record.decisionRows.map(row => [...row]), detailRows: record.detailRows.map(row => [...row]) }));
  const makeState = config => {
    const records = cloneConfigRecords(config);
    if (config.key === 'special') records.forEach(record => applySpecialExpiry(record));
    return { records, undrawnRecords: config.key === 'lottery' ? lotteryUndrawnRecords.map(record => ({ ...record, lastCall: { ...record.lastCall } })) : [], roster: 'winners', search: '', status: '', period: 'all', filters: Object.fromEntries(config.filters.map(([key]) => [key, []])) };
  };
  const normalized = value => String(value || '').trim().toLowerCase();
  function filterSummaryQueryRecords(records, mode, keyword = '') {
    if (!Array.isArray(records) || !['approved', 'all'].includes(mode)) return [];
    const term = normalized(keyword);
    return records.filter(record => {
      if (mode === 'approved' && record.status !== 'approved') return false;
      if (!term) return true;
      return normalized([
        record.id, record.title, record.subtitle, record.actor, record.phone, record.level,
        ...(record.tags || []), ...(record.storeLine || []),
        ...(record.decisionRows || []).flat(), ...(record.detailRows || []).flat()
      ].join(' ')).includes(term);
    });
  }
  function filterRecords(records, state) {
    const term = normalized(state.search);
    return records.filter(record => {
      if (state.status && record.status !== state.status) return false;
      if (state.period !== 'all' && !record.periods.includes(state.period)) return false;
      if (term && !normalized([record.id, record.title, record.subtitle, record.actor, record.phone, record.level, ...(record.tags || []), ...record.decisionRows.flat(), (record.facets?.calendar || []).includes('阳历') ? '新历' : ''].join(' ')).includes(term)) return false;
      return Object.entries(state.filters).every(([facet, selected]) => {
        if (!selected.length) return true;
        if (facet === 'activity') return selected.some(value => value === '全部僵尸粉' ? /僵尸粉$/.test(record.activity || '') : record.activity === value);
        return selected.some(value => (record.facets[facet] || []).includes(value));
      });
    });
  }
  const lotteryInventoryStatus = record => record.available <= 0 ? 'out' : record.available <= 2 ? 'low' : 'available';
  function filterLotteryInventory(records, search = '', status = '') {
    const term = normalized(search);
    return records.filter(record => {
      if (status && lotteryInventoryStatus(record) !== status) return false;
      return !term || normalized([record.id, record.prize, record.tier, record.sku, record.store].join(' ')).includes(term);
    });
  }
  function filterLotteryUndrawnRecords(records, search) {
    const term = normalized(search);
    if (!term) return [...records];
    return records.filter(record => normalized([record.id, record.actor, record.phone, record.level, record.memberType, record.memberStore, record.activity, record.activityTitle].join(' ')).includes(term));
  }
  function commitRecord(record, status, reason = '', reviewer = '李木子', reviewedAt = '2026-09-04 10:48:00') {
    if (!record || record.status !== 'pending' || !['approved', 'rejected'].includes(status)) return false;
    record.status = status;
    if(status==='approved')globalThis.StoreOps?.credit(record.id);
    record.reviewer = reviewer;
    record.reviewedAt = reviewedAt;
    record.rejectionReason = status === 'rejected' ? reason.trim() : '';
    if (status === 'rejected' && record.paymentStatus === 'paid' && !record.refundRequiresInStore) record.paymentStatus = 'refunded';
    return true;
  }
  const transactionRevenue = records => records.reduce((total, record) => total + (record.paymentStatus === 'paid' ? Number(record.paidAmount) || 0 : 0), 0);
  const refundRevenue = records => records.reduce((total, record) => total + (record.paymentStatus === 'refunded' ? Number(record.refundAmount ?? record.paidAmount) || 0 : 0), 0);
  const formatRevenue = value => (Math.round((Number(value) || 0) * 100) / 100).toFixed(2);
  const shouldShowPaidBadge = (config, record) => Boolean(['special', 'presale'].includes(config?.key) && record?.status === 'pending' && record?.paymentStatus === 'paid');
  const canRefundPresaleOrder = (config, record) => Boolean(config?.key === 'presale' && record?.paymentStatus === 'paid' && Number(record?.paidAmount) > 0);
  function refundPresaleOrder(record, { confirmedInStore = false, operator = '李木子', refundedAt = '2026-09-09 10:18:00' } = {}) {
    if (!record || record.paymentStatus !== 'paid' || !record.refundRequiresInStore || !confirmedInStore || !(Number(record.paidAmount) > 0)) return false;
    const amount = Number(record.paidAmount);
    record.paymentStatus = 'refunded';
    record.refundStatus = '退款成功';
    record.refundAmount = amount;
    record.refundMethod = '原路退回微信零钱';
    record.refundOperator = String(operator || '店员').trim() || '店员';
    record.refundedAt = refundedAt;
    record.metricDone = false;
    record.status = 'rejected';
    record.rejectionReason = '顾客到店申请退款，已原路退回微信零钱';
    record.subtitle = record.subtitle.replace(/已付(?:订金|全款)\s*¥[0-9.]+/, `已退款 ¥${formatRevenue(amount)}`);
    record.decisionRows = record.decisionRows.map(row => row[0] === '付款状态' ? ['付款状态', '已退款'] : row);
    if (record.facets?.payment) record.facets.payment = ['已退款'];
    return true;
  }
  const rowValue = (record, label) => [...record.decisionRows, ...record.detailRows].find(row => row[0] === label)?.[1] || '';
  const claimAuditFacts = record => {
    const claimEntry = String(record?.claimEntry || rowValue(record, '领取入口')).trim();
    const applicationId = String(record?.id || '').trim();
    return { claimEntry, applicationId, hasClaimEntry: CLAIM_ENTRY_METHODS.includes(claimEntry), hasApplicationId: Boolean(applicationId) };
  };
  const foldDetailRows = rows => rows.filter(([label]) => !['申请编号', '生日登记', '领取有效期', '历史领取'].includes(label));
  function updateMemberProfile(record, updates = {}) {
    if (!record) return false;
    const profile = record.memberProfile || record;
    const memberType = String(profile.memberType || (profile.tags || record.tags || []).find(tag => MEMBER_TYPES.includes(tag)) || '小程序会员').trim();
    const level = MEMBER_LEVELS.includes(profile.level) ? profile.level : '普通会员';
    const values = Object.fromEntries(['actor', 'phone', 'unit', 'memberStore', 'region', 'address'].map(key => [key, String(updates[key] || '').trim()]));
    if (['actor', 'phone', 'memberStore'].some(key => !values[key])) return false;
    globalThis.StoreOps?.logProfile(record,profile,values);
    Object.assign(profile, values);
    if (!record.memberProfile) {
      record.avatar = Array.from(values.actor)[0] || record.avatar;
      record.tags = [memberType, level, ...(record.tags || []).filter(tag => !MEMBER_TYPES.includes(tag) && !MEMBER_LEVELS.includes(tag))];
      if (record.facets?.memberType) record.facets.memberType = [memberType];
      if (record.facets?.level) record.facets.level = [level];
      record.storeLine = (record.storeLine || []).map(item => /^会员门店：/.test(item) ? `会员门店：${values.memberStore}` : item);
    }
    return true;
  }
  const memberForReview = record => record?.memberProfile || record;
  function updateMemberStatus(record, field, value) {
    const member = memberForReview(record);
    if (!member) return false;
    if (field === 'phoneStatus' && PHONE_STATUSES.includes(value)) {
      member.phoneStatus = value;
      return true;
    }
    if (field === 'locality' && MEMBER_LOCALITIES.includes(value)) {
      member.locality = value;
      member.isNonLocal = value === '外地会员';
      return true;
    }
    if (field === 'level' && MEMBER_LEVELS.includes(value)) {
      member.level = value;
      if (!record.memberProfile) {
        const memberType = (record.tags || []).find(tag => MEMBER_TYPES.includes(tag)) || '小程序会员';
        record.tags = [memberType, value, ...(record.tags || []).filter(tag => !MEMBER_TYPES.includes(tag) && !MEMBER_LEVELS.includes(tag))];
        if (record.facets?.level) record.facets.level = [value];
      }
      return true;
    }
    return false;
  }
  function pushLabelFor(contextLabel = '审核申请') {
    const label = String(contextLabel || '审核申请');
    if (/抽奖|中奖/.test(label)) return '抽奖推送';
    if (/预售/.test(label)) return '预售推送';
    if (/生日/.test(label)) return '生日推送';
    if (/特价/.test(label)) return '特价推送';
    if (/免费/.test(label)) return '免费礼品推送';
    if (/积分/.test(label)) return '会员积分推送';
    if (/分销/.test(label)) return '分销推广推送';
    const business = label.replace(/(?:礼品|订单|活动)?(?:申请|审核)$/g, '').trim();
    return `${business || '审核'}推送`;
  }
  function pushHistoryFor(record = {}, contextLabel = '审核申请') {
    if (record.hasPushHistory === false) return [];
    const member = memberForReview(record) || {};
    const memberType = String(member.memberType || member.type || (member.tags || record.tags || []).find(tag => MEMBER_TYPES.includes(tag)) || '').trim();
    const phoneStatus = String(member.phoneStatus || record.phoneStatus || '正常').trim();
    const followed = typeof member.followed === 'boolean' ? member.followed : record.followed;
    const base = [record.reviewedAt, record.orderedAt, record.lastCall?.dialedAt]
      .map(value => String(value || '').trim())
      .find(value => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(value)) || '2026-09-09 09:00';
    const minute = base.slice(0, 16);
    const applicationId = String(record.id || record.applicationId || '未关联申请单号').trim();
    const failedPhone = ['空号', '停机'].includes(phoneStatus);
    const pushLabel = pushLabelFor(contextLabel);
    return [
      { id: `${applicationId}-sms`, channel: '短信推送', icon: 'message-square', sentAt: `${minute}:08`, status: failedPhone ? '失败' : '成功', result: failedPhone ? `号码状态为${phoneStatus}，短信未送达` : '运营商已接收', content: pushLabel },
      { id: `${applicationId}-wechat`, channel: '公众号推送', icon: 'messages-square', sentAt: `${minute}:14`, status: followed === false ? '失败' : '成功', result: followed === false ? '会员未关注公众号，服务通知未送达' : '公众号服务通知已送达', content: pushLabel },
      { id: `${applicationId}-mini`, channel: '微信推送', icon: 'bell', sentAt: `${minute}:21`, status: memberType === '小程序会员' ? '成功' : '失败', result: memberType === '小程序会员' ? '微信消息已送达' : '会员未授权微信消息', content: pushLabel }
    ];
  }
  const memberStatusFacts = record => {
    const member = memberForReview(record);
    return {
      phoneStatus: ['空号', '停机'].includes(member?.phoneStatus) ? member.phoneStatus : '',
      locality: member?.locality || (member?.isNonLocal === true ? '外地会员' : member?.isNonLocal === false ? '本地会员' : '')
    };
  };
  const memberAlertFacts = record => {
    const member = memberForReview(record);
    return {
      emptyNumber: ['空号', '停机'].includes(member?.phoneStatus),
      notFollowed: member?.followed === false,
      zombieMember: /僵尸粉$/.test(member?.activity || '')
    };
  };
  const hasMemberAlerts = record => Object.values(memberAlertFacts(record)).some(Boolean);
  const hasConfiguredMemberAlerts = (config, record) => {
    const { emptyNumber, notFollowed, zombieMember } = memberAlertFacts(record);
    return emptyNumber || notFollowed || Boolean(config?.supportsZombieAlerts && zombieMember);
  };
  const afterColon = value => String(value || '').replace(/^.*?[：:]/, '').trim();
  const splitValues = value => String(value || '').split(/[、，,]/).map(item => item.trim()).filter(Boolean);
  function recordValues(record, source) {
    if (source.startsWith('facet:')) return record.facets[source.slice(6)] || [];
    if (source === 'reviewer') return record.autoReviewed ? [] : [record.reviewer || '待审核'];
    if (source === 'servicePerson') return [record.servicePerson || '未分配'];
    if (source === 'level') return [record.level].filter(Boolean);
    if (source === 'activity') return /僵尸粉$/.test(record.activity || '') ? ['全部僵尸粉', record.activity] : [];
    if(source==='orderYear')return [String(record.orderedAt||'').slice(0,4)];
    if (source === 'birthdayMonth') {
      const birthday = rowValue(record, '生日') || rowValue(record, '生日登记');
      const calendar = record.facets.calendar?.[0] || '';
      const solar = birthday.match(/年(\d{1,2})月/);
      const lunar = birthday.match(/([正一二三四五六七八九十冬腊]+月)/);
      return [solar ? `${calendar}${Number(solar[1])}月` : lunar ? `${calendar}${lunar[1]}` : '月份未登记'];
    }

    if (source === 'claimStore') {
      const entry = record.storeLine.find(item => /本次领取|领取门店|领奖门店/.test(item));
      return entry ? splitValues(afterColon(entry)) : ['门店未记录'];
    }
    if (source === 'claimStatus') return [record.metricDone ? '已领取' : record.status === 'rejected' ? '不可领取' : '待领取'];
    if (source === 'applicableStore') return splitValues(rowValue(record, '适用门店') || afterColon(record.storeLine.find(item => /适用门店/.test(item))));
    if (source === 'discountBand') {
      const discount = Number(record.subtitle.match(/([0-9.]+)折/)?.[1]);
      return [!Number.isFinite(discount) ? '折扣未设置' : discount < 5 ? '5折以下' : discount <= 7 ? '5—7折' : discount < 9 ? '7—9折' : '9折以上'];
    }
    if (source === 'submitter') {
      const entry = record.storeLine.find(item => /提交人/.test(item));
      return [entry ? afterColon(entry) : '提交人未记录'];
    }
    return [];
  }
  const queryGroups = (config, modeKey = 'advanced') => {
    const menu = professionalMenus[config.key];
    if (modeKey !== 'advanced') {
      const tile = menu.tiles.find(([key]) => key === modeKey) || menu.tiles[0];
      return [{ key: tile[0], title: tile[5], source: tile[4] }];
    }
    const sources = config.key === 'birthday'
      ? ['memberType', 'level', 'activity', 'birthdayProgress', 'calendar', 'birthdayMonth', 'claimEntry', 'reviewer', 'service']
      : config.key === 'lottery'
        ? ['prize', 'claimStatus', 'level', 'reviewer', 'service']
        : config.key === 'presale'
          ? ['product', 'orderStore', 'payment', 'memberType', 'level', 'reviewer']
        : config.key === 'special'
            ? ['applyStore', 'scopeStore', 'category', 'discount', 'effect', 'submitter', 'reviewer']
            : ['shareChannel', 'subjectType', 'memberType', 'level', 'reviewer'];
    return sources.map(key => {
      const tile = menu.tiles.find(([tileKey]) => tileKey === key);
      return { key: tile[0], title: tile[5], source: tile[4] };
    });
  };
  const visibleQueryGroups = (config, modeKey, primaryGroups, allGroups) => {
    const visible = primaryGroups[0] ? [primaryGroups[0]] : [];
    if (config.key === 'birthday' && modeKey !== 'advanced') {
      if (modeKey === 'birthdayMonth') visible.length = 0;
      if (modeKey === 'birthdayProgress') {
        const calendarGroup = allGroups.find(group => group.key === 'calendar');
        if (calendarGroup) visible.push(calendarGroup);
      }
      if (modeKey !== 'level') {
        const levelGroup = allGroups.find(group => group.key === 'level');
        if (levelGroup) visible.push(levelGroup);
      }
      return visible;
    }
    if (config.key !== 'lottery' || modeKey === 'advanced' || modeKey === 'level' || modeKey === 'activityHistory') return visible;
    const levelGroup = allGroups.find(group => group.key === 'level');
    if (levelGroup) visible.push(levelGroup);
    return visible;
  };
  const makeQueryState = () => ({ keyword: '', status: '', selections: {} });
  function nextQuerySelection(key, selected, value) {
    if (!value) return [];
    if (key === 'activity' && value === '全部僵尸粉') return selected.includes(value) ? [] : [value];
    const available = key === 'activity' ? selected.filter(item => item !== '全部僵尸粉') : selected;
    return available.includes(value) ? available.filter(item => item !== value) : [...available, value];
  }
  function filterQueryRecords(records, state, groups) {
    const term = normalized(state.keyword);
    return records.filter(record => {
      if (state.status && record.status !== state.status) return false;
      if (term && !normalized([record.id, record.title, record.subtitle, record.actor, record.phone, record.level, ...record.tags, ...record.decisionRows.flat(), ...record.detailRows.flat(), (record.facets?.calendar || []).includes('阳历') ? '新历' : ''].join(' ')).includes(term)) return false;
      return groups.every(group => {
        const selected = state.selections[group.key] || [];
        return !selected.length || selected.some(value => recordValues(record, group.source).includes(value));
      });
    });
  }

  const birthdayLunarMonths = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '腊月'];
  const birthdayMonthOptions = calendar => (calendar === '阴历' ? birthdayLunarMonths : Array.from({ length: 12 }, (_, index) => `${index + 1}月`))
    .map(label => ({ label, value: `${calendar === '阴历' ? '阴历' : '阳历'}${label}` }));

  function create({ root, runtimeFrame, showFrame, refreshIcons, icon, showToast, openSetting, openInventoryAlert = () => {}, getInventoryAlertCount = () => 0, canReviewCommission = true }) {
    const states = new Map();
    const queryStates = new Map();
    const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const calendarLabel = value => value === '阳历' ? '阳历（新历）' : value;
    const stateFor = config => {
      if (!states.has(config.key)) states.set(config.key, makeState(config));
      return states.get(config.key);
    };
    const queryStateFor = (config, modeKey) => {
      const key = `${config.key}:${modeKey}`;
      if (!queryStates.has(key)) queryStates.set(key, makeQueryState());
      return queryStates.get(key);
    };
    const statusButtons = state => [['', '全部'], ['pending', '待审核'], ['approved', '已通过'], ['rejected', '未通过']].map(([value, label]) => `<button type="button" data-activity-status="${value}" class="${state.status === value ? 'is-active' : ''}">${label}</button>`).join('');
    const periodButtons = (config, state) => config.quickTabs.map(([value, label]) => `<button type="button" data-activity-period="${value}" class="${state.period === value ? 'is-active' : ''}">${label}</button>`).join('');
    const inventoryAlertButton = config => {
      if (!['birthday', 'lottery'].includes(config.key)) return '';
      const count = Math.max(0, Number(getInventoryAlertCount()) || 0);
      return `<button type="button" class="mss-freegift-stock-trigger" data-activity-stock-alert-trigger aria-label="查看库存预警商品">${icon('package-search')}<span>库存预警</span><b data-stock-alert-count${count ? '' : ' hidden'}>${count || ''}</b></button>`;
    };
    const filterGroups = (config, state) => config.filters.map(([key, label, hint, values]) => {
      const selected = state.filters[key] || [];
      return `<section class="mss-freegift-filter-group"><b>${esc(label)}</b><small>${esc(hint)}</small><div class="mss-freegift-filter-chips mss-activity-filter-chips" data-activity-filter-group="${esc(key)}"><button type="button" data-activity-filter-value="" class="${selected.length ? '' : 'is-active'}" aria-pressed="${String(!selected.length)}">不限</button>${values.map(value => `<button type="button" data-activity-filter-value="${esc(value)}" class="${selected.includes(value) ? 'is-active' : ''}" aria-pressed="${String(selected.includes(value))}">${esc(key === 'calendar' ? calendarLabel(value) : value)}</button>`).join('')}</div></section>`;
    }).join('');
    const shell = (config, state) => `
      <section class="mss-phone mss-freegift-phone mss-activity-audit-phone is-${config.accent}" aria-label="${esc(config.title)}">
        <header class="mss-freegift-hero">
          <div class="mss-freegift-topbar">
            <button type="button" class="mss-icon-button mss-runtime-back" aria-label="返回活动审核">${icon('chevron-left')}<span>返回</span></button>
            <div><strong>${esc(config.title)}</strong></div>
            <button type="button" class="mss-freegift-pro-open" data-activity-pro-open aria-label="打开专业查询" aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button>
          </div>
          <div class="mss-freegift-summary${['birthday', 'lottery'].includes(config.key) ? ' has-stock-alert' : ''}">
            <span class="mss-activity-summary-icon">${icon(config.icon)}</span>
            <div><b data-activity-summary-title>${esc(config.summaryTitle)}</b><small data-activity-summary-text>${esc(config.summaryText)}</small></div>
            ${inventoryAlertButton(config)}
            <em data-activity-pending-count></em>
          </div>
          <nav class="mss-freegift-period" data-lottery-winner-only aria-label="快捷时间范围">${periodButtons(config, state)}</nav>
        </header>
        <main class="mss-freegift-body">
          ${config.key === 'lottery' ? `<nav class="mss-lottery-roster-tabs" data-lottery-roster-tabs aria-label="抽奖名单类型"><button type="button" class="is-active" data-lottery-roster="winners" aria-selected="true">已抽奖人列表 <small>${state.records.length}</small></button><button type="button" data-lottery-roster="undrawn" aria-selected="false">未抽奖人列表 <small>${state.undrawnRecords.length}</small></button></nav>` : ''}
          <label class="mss-freegift-search">${icon('search')}<input type="search" data-activity-search value="${esc(state.search)}" placeholder="${esc(config.searchPlaceholder)}" aria-label="${esc(config.searchPlaceholder)}"></label>
          <nav class="mss-freegift-status" data-lottery-winner-only aria-label="审核状态">${statusButtons(state)}</nav>
          <dl class="mss-freegift-totals${config.refundLabel ? ' is-four' : config.revenueLabel ? ' is-three' : ''}" data-lottery-winner-only aria-label="${esc(config.title)}统计">
            <div${config.key === 'presale' ? ` class="mss-activity-stat-query" role="button" tabindex="0" data-activity-summary-query="approved" aria-label="查询${esc(config.metricLabel)}" aria-pressed="false"` : ''}><dt>${esc(config.metricLabel)}</dt><dd><b data-activity-completed>0</b><span>${esc(config.metricUnit)}</span></dd></div>
            <div${config.key === 'presale' ? ` class="mss-activity-stat-query" role="button" tabindex="0" data-activity-summary-query="all" aria-label="查询全部${esc(config.totalLabel)}" aria-pressed="false"` : ''}><dt>${esc(config.totalLabel)}</dt><dd><b data-activity-total>0</b><span>${esc(config.totalUnit)}</span></dd></div>
            ${config.revenueLabel ? `<div><dt>${esc(config.revenueLabel)}</dt><dd><b data-activity-revenue>0.00</b><span>${esc(config.revenueUnit)}</span></dd></div>` : ''}
            ${config.refundLabel ? `<div><dt>${esc(config.refundLabel)}</dt><dd><b data-activity-refund-total>0.00</b><span>${esc(config.refundUnit)}</span></dd></div>` : ''}
          </dl>
          <div class="mss-freegift-list-head"><div><b data-activity-list-title>${esc(config.listTitle)}</b><small data-activity-result-count aria-live="polite"></small></div><button type="button" class="mss-freegift-filter-open" data-lottery-winner-only data-activity-filter-open aria-haspopup="dialog" aria-expanded="false">${icon('sliders-horizontal')}<span>筛选</span><b data-activity-filter-count hidden>0</b></button></div>
          <section class="mss-freegift-list" data-activity-list aria-label="${esc(config.title)}申请列表"></section>
          <div class="mss-freegift-filter-empty mss-activity-empty" data-activity-empty role="status" hidden><b data-activity-empty-title>${esc(config.emptyTitle)}</b><p data-activity-empty-text>${esc(config.emptyText)}</p><button type="button" data-activity-clear>清除查询条件</button></div>
        </main>
        <button type="button" class="mss-freegift-overlay" data-activity-overlay aria-label="关闭抽屉" aria-hidden="true"></button>
        <aside class="mss-freegift-drawer mss-activity-filter-drawer" role="dialog" aria-modal="true" aria-label="${esc(config.filterTitle)}" aria-hidden="true" inert>
          <header class="mss-freegift-drawer-head"><div><b>${esc(config.filterTitle)}</b><small>${esc(config.filterText)}</small></div><button type="button" class="mss-freegift-drawer-close" data-activity-drawer-close aria-label="关闭筛选">${icon('x')}</button></header>
          <div class="mss-freegift-drawer-body"><p class="mss-activity-filter-note">每个条件均可多选；同组匹配任意一项，不同条件之间取交集。</p>${filterGroups(config, state)}</div>
          <footer class="mss-freegift-drawer-foot"><button type="button" data-activity-filter-reset>重置</button><button type="button" class="is-primary" data-activity-filter-apply>查看申请</button></footer>
        </aside>
        <aside class="mss-freegift-drawer mss-freegift-action-drawer mss-activity-action-drawer" role="dialog" aria-modal="true" aria-label="申请详情与操作" aria-hidden="true" inert>
          <header class="mss-freegift-drawer-head"><div><b data-activity-action-title>申请操作</b><small data-activity-action-subtitle></small></div><button type="button" class="mss-freegift-drawer-close" data-activity-drawer-close aria-label="关闭申请操作">${icon('x')}</button></header>
          <div class="mss-freegift-drawer-body"><section class="mss-freegift-drawer-group"><nav class="mss-freegift-action-nav">
            <button type="button" data-activity-menu="details"><span class="c-blue">${icon(config.detailsMode === 'profile' ? 'contact-round' : 'file-search')}</span><div><b>${esc(config.detailsAction)}</b><small>${esc(config.detailsHint || '展开当前申请的业务核验信息')}</small></div>${icon('chevron-right')}</button>
            ${config.key==='presale'?'<button type="button" data-activity-menu="refund" hidden><span class="c-orange">'+icon('wallet-cards')+'</span><div><b>申请退款</b><small>退回本次预售付款</small></div>'+icon('chevron-right')+'</button>':''}
            <button type="button" data-activity-menu="status"><span class="c-blue">${icon('user-round-cog')}</span><div><b>会员状态转换</b><small>修改号码状态及会员归属</small></div>${icon('chevron-right')}</button>
            <button type="button" data-activity-menu="service-person"><span class="c-blue">${icon('user-round-check')}</span><div><b>更改服务人员</b><small>更正本次服务人员并自动保留原人员</small></div>${icon('chevron-right')}</button>
            <button type="button" data-activity-menu="service-history"><span class="c-blue">${icon('history')}</span><div><b>服务人员更改记录</b><small>查看更改前人员、操作人和时间</small></div>${icon('chevron-right')}</button>
            <button type="button" data-activity-menu="history"><span class="c-blue">${icon('archive')}</span><div><b>${esc(config.historyAction)}</b><small>查看与当前申请相关的历史记录</small></div>${icon('chevron-right')}</button>
            ${config.supportsCalls ? `<button type="button" data-activity-menu="push"><span class="c-blue">${icon('send')}</span><div><b>其他推送</b><small>查询短信、公众号和微信推送记录</small></div>${icon('chevron-right')}</button>` : ''}
          </nav></section></div>
        </aside>
        <div class="mss-freegift-review-layer mss-activity-review-layer" data-activity-review-layer hidden>
          <button type="button" class="mss-freegift-review-shade" data-activity-review-cancel tabindex="-1" aria-label="关闭审核确认"></button>
          <section class="mss-freegift-review-dialog" role="dialog" aria-modal="true" aria-labelledby="${config.kind}-review-title">
            <header class="mss-freegift-review-head"><div><h3 id="${config.kind}-review-title" tabindex="-1" data-activity-review-title>审核确认</h3><p data-activity-review-subtitle></p><p data-purchase-note hidden></p></div><button type="button" class="mss-freegift-review-close" data-activity-review-cancel aria-label="关闭审核确认">${icon('x')}</button></header>
            <form class="mss-freegift-review-form" data-activity-review-form novalidate>
              <div class="mss-freegift-review-fields"><section class="mss-activity-member-alerts" data-activity-member-alerts hidden><b>系统已识别的会员异常</b><div data-activity-phone-alert hidden><span>号码状态</span><strong data-activity-phone-alert-value></strong></div><div data-activity-follow-alert hidden><span>公众号关注</span><strong data-activity-follow-alert-value></strong></div><div data-activity-zombie-alert hidden><span>僵尸粉状态</span><strong data-activity-zombie-alert-value></strong></div><p>${esc(config.approveAlertText || '系统已识别以下异常状态，请确认后再通过审核。')}</p></section><section class="mss-activity-checks" data-activity-review-checks><b>本次审核要点</b>${config.checks.map(item => `<p>${icon('circle-check')}<span>${esc(item)}</span></p>`).join('')}</section><label class="mss-freegift-review-field mss-activity-reject-field" data-activity-reject-field hidden><span><i class="mss-freegift-review-required">*</i>未通过原因<small>2—30个字</small></span><textarea data-activity-reject-reason maxlength="30" rows="3" placeholder="请填写具体原因"></textarea><em data-activity-reject-error hidden></em></label></div>
              <footer class="mss-freegift-review-foot"><button type="button" data-activity-review-cancel>取消</button><button type="submit" class="is-primary" data-activity-review-submit>确认通过</button></footer>
            </form>
          </section>
        </div>
      </section>`;

    const rowsHTML = rows => rows.map(([label, value, strong]) => `<div><dt>${esc(label)}</dt><dd${strong ? ' class="is-emphasis"' : ''}>${esc(value)}</dd></div>`).join('');
    function renderActivityCallSummary(record) {
      const call = record.lastCall || {};
      const hasCall = Boolean(call.result || call.dialedAt);
      const attempts = Number.isInteger(call.attempts) && call.attempts >= 0 ? call.attempts : 0;
      if (!hasCall) return `<div class="mss-freegift-call-empty"><dt>最后通话状态</dt><dd>暂无通话记录</dd></div>`;
      const channel = ['智能呼叫', '人工坐席'].includes(call.channel) ? call.channel : '未记录';
      const missedAttempts = channel === '人工坐席' ? `<dt class="mss-freegift-call-missed-label">未接通次数</dt><dd class="mss-freegift-call-missed">${attempts}次</dd>` : '';
      const duration = call.result === '已接通' ? `<dt class="mss-freegift-call-duration-label">通话时长</dt><dd class="mss-freegift-call-duration">${esc(call.duration || '未记录')}</dd>` : '';
      return `<div class="mss-freegift-call-channel mss-freegift-call-seat"><dt>呼叫类型</dt><dd>${esc(channel)}</dd>${missedAttempts}</div><div class="mss-freegift-call-outcome"><dt>最后通话状态</dt><dd>${esc(call.result || '未记录')}</dd>${duration}</div><div><dt>最后通话时间</dt><dd>${esc(call.dialedAt || '未记录')}</dd></div>`;
    }
    function renderActivityCallRecording(record) {
      const call = record.lastCall || {};
      const source = typeof call.recordingUrl === 'string' ? call.recordingUrl.trim() : '';
      const isDemoAudio = /^data:audio\/wav;base64,[a-z\d+/=]+$/i.test(source);
      const scheme = source.match(/^([a-z][a-z\d+.-]*):/i);
      const hasRecording = Boolean(source && !/[\u0000-\u001f\u007f]/.test(source) && (isDemoAudio || !scheme || /^https?$/i.test(scheme[1])));
      return `<div class="mss-freegift-recording"><div class="mss-freegift-recording-head"><b>通话录音</b><small data-recording-status role="status">${hasRecording ? (isDemoAudio ? '原型示例录音' : '') : '暂无录音'}</small>${hasRecording ? '' : '<button type="button" class="mss-freegift-recording-unavailable" disabled aria-label="播放录音，暂无录音"><span aria-hidden="true">▶</span>播放录音</button>'}</div>${hasRecording ? `<audio data-call-recording controls preload="none" aria-label="${esc(record.actor || '会员')}的通话录音" src="${esc(source)}"></audio>` : ''}</div>`;
    }
    function renderActivityCallFacts(record) {
      const call = record.lastCall || {};
      const channel = ['智能呼叫', '人工坐席'].includes(call.channel) ? call.channel : '未记录';
      const attempts = Number.isInteger(call.attempts) && call.attempts >= 0 ? `${call.attempts}次` : '未记录';
      const missedAttempts = channel === '人工坐席' ? `<div><dt>未接通次数</dt><dd>${esc(attempts)}</dd></div>` : '';
      return `<h4>通话明细</h4><dl class="mss-freegift-call-details"><div><dt>呼叫类型</dt><dd>${esc(channel)}</dd></div>${missedAttempts}<div><dt>最后接通时间</dt><dd>${esc(call.connectedAt || '暂无记录')}</dd></div></dl>`;
    }
    function renderActivityCallDetails(record) {
      return `${renderActivityCallFacts(record)}${renderActivityCallRecording(record)}`;
    }
    function activityFoldHTML(config, record, { rejection = '', includeDescription = false, title = config.foldTitle } = {}) {
      const recordingOnly = config.recordingOnlyFold && config.supportsCalls;
      const detailRows = foldDetailRows(record.detailRows);
      const details = detailRows.length ? `<dl class="mss-freegift-audit-meta mss-freegift-fold-meta">${rowsHTML(detailRows)}</dl>` : '';
      const content = recordingOnly
        ? `<section class="mss-freegift-call-fold" aria-label="通话录音">${renderActivityCallRecording(record)}</section>`
        : `${details}${rejection}${includeDescription ? `<p class="mss-freegift-description"><b>审核说明：</b>${esc(record.description)}</p>` : ''}${config.supportsCalls ? `<section class="mss-freegift-call-fold" aria-label="通话明细">${renderActivityCallDetails(record)}</section>` : ''}`;
      return `<details class="mss-freegift-fold"><summary><span>${icon('info')}${esc(recordingOnly ? '查看通话录音' : title)}</span>${icon('chevron-down')}</summary><div class="mss-freegift-fold-content">${content}</div></details>`;
    }
    function activityFollowInfoHTML(record) {
      const followText = record.followed === true ? '已关注' : record.followed === false ? '未关注' : '未记录';
      return `<dl class="mss-freegift-follow-info"><dt>公众号关注</dt><dd><b class="mss-freegift-follow-status${record.followed === true ? ' is-followed' : ''}" data-card-follow>${followText}</b></dd></dl>`;
    }
    const activityStatusLabel = record => record.refundStatus === '退款成功' ? '已退款' : record.systemRejected ? '系统拒绝' : STATUS_LABELS[record.status];
    const activityRejectionHTML = record => record.status === 'rejected' && record.rejectionReason ? `<dl class="mss-freegift-audit-meta mss-freegift-rejection-reason"><div><dt>拒绝原因</dt><dd>${esc(record.rejectionReason)}</dd></div></dl>` : '';
    const activityPaymentBadgeHTML = (config, record) => shouldShowPaidBadge(config, record) ? '<span class="mss-payment-paid-badge">已付款</span>' : '';
    function presaleRefundHTML(config, record) {
      if (config.key !== 'presale') return '';
      if (record.paymentStatus === 'refunded') return `<section class="mss-presale-refund-result" aria-label="预售退款结果"><span>${icon('circle-check-big')}</span><div><b>退款成功 · ¥${esc(formatRevenue(record.refundAmount || record.paidAmount))}</b><small>${esc(record.refundMethod || '原路退回微信零钱')}</small></div></section>`;
      if (!canRefundPresaleOrder(config, record)) return '';
      return `<button type="button" class="mss-presale-refund-action" data-activity-refund aria-haspopup="dialog"><span>${icon('wallet-cards')}</span><div><b>办理退款</b><small>顾客本人到店后，由店员操作原路退款</small></div>${icon('chevron-right')}</button>`;
    }
    function activityMemberStatusChips(record) {
      const { phoneStatus, locality } = memberStatusFacts(record);
      const area = `<button type="button" data-edit-area="${esc(locality)}">${esc(locality || '未设置归属')}</button>`;
      const warning = phoneStatus ? `<button type="button" data-edit-phone class="is-danger">${esc(phoneStatus)}</button>` : '';
      return (globalThis.ActivityTools?.auditLocation(record,area) || area) + warning;
    }
    function activityMemberLevel(record, editable = false) {
      const tag = record.level;
      if (!tag) return '';
      const tone = memberLevelTone(tag);
      const meaning = memberLevelMeaning(tag);
      return editable
        ? `<button type="button" class="is-level ${tone}" data-activity-level-edit aria-label="${esc(tag)}，${esc(meaning)}，点击修改会员等级" title="${esc(meaning)} · 点击修改">${esc(tag)}</button>`
        : `<span class="is-level ${tone}" title="${esc(meaning)}">${esc(tag)}</span>`;
    }
    function activityMemberTagChips(record, withLevel = true) {
      const tags = [...new Set(record.tags || [])].filter(tag => tag && tag !== record.level);
      return tags.map(tag => `<span class="${MEMBER_TYPES.includes(tag)?'is-type':'is-extra'}">${esc(tag)}</span>`).join('') +
        (withLevel ? activityMemberLevel(record) : '');
    }
    function lotteryUndrawnCardHTML(record) {
      const zombie = /僵尸粉$/.test(record.activity || '');
      return `<article class="mss-freegift-card mss-lottery-undrawn-card" data-lottery-undrawn-id="${esc(record.id)}">
        <div class="mss-freegift-card-main">
          <header class="mss-freegift-card-head"><em class="mss-freegift-state">未抽奖</em><small>${esc(record.activityTitle)}</small></header>
          <p class="mss-audit-application-id">名单编号：<b>${esc(record.id)}</b></p>
          <div class="mss-freegift-member"><span class="mss-freegift-avatar">${esc(record.avatar)}</span><div><span class="mss-freegift-member-name"><b>${esc(record.actor)}</b>${activityMemberLevel(record,true)}</span><small>${esc(record.phone)}</small></div><button type="button" class="mss-freegift-contact" data-activity-contact>${icon('phone')}<span>联系</span></button></div>
          <div class="mss-freegift-member-tags" aria-label="会员类型、等级与状态">${activityMemberTagChips({ ...record, tags: [record.memberType] }, false)}${activityMemberStatusChips(record)}${zombie ? `<span class="is-zombie">${esc(record.activity)}</span>` : ''}</div>
          <p class="mss-freegift-member-store"><span>会员门店：${esc(record.memberStore)}</span><span>参与时间：${esc(record.joinedAt)}</span></p>
          ${activityFollowInfoHTML(record)}
          <section class="mss-lottery-undrawn-call-facts" aria-label="通话明细">${renderActivityCallFacts(record)}</section>
        </div>
        <details class="mss-freegift-fold"><summary><span>${icon('info')}查看通话录音</span>${icon('chevron-down')}</summary><div class="mss-freegift-fold-content"><section class="mss-freegift-call-fold" aria-label="通话录音">${renderActivityCallRecording(record)}</section></div></details>
      </article>`;
    }
    function bindActivityCallRecordings(frame) {
      const recordings = [...frame.querySelectorAll('[data-call-recording]')];
      recordings.forEach(audio => {
        const fold = audio.closest('.mss-freegift-fold');
        const status = audio.closest('.mss-freegift-recording')?.querySelector('[data-recording-status]');
        audio.addEventListener('play', () => { recordings.forEach(other => { if (other !== audio) other.pause(); }); });
        audio.addEventListener('playing', () => { if (status) status.textContent = ''; });
        audio.addEventListener('error', () => { if (status) status.textContent = '录音暂时无法播放，请稍后重试'; });
        fold?.addEventListener('toggle', () => { if (!fold.open) audio.pause(); });
      });
    }
    function cardHTML(config, record) {
      const reviewed = record.status !== 'pending';
      const reviewerRows = `${reviewed && !record.autoReviewed && record.reviewer ? `<div><dt>审核人</dt><dd>${esc(record.reviewer)}</dd></div>` : ''}<div><dt>服务人员</dt><dd>${esc(record.servicePerson || '未指定')}</dd></div>`;
      const reviewedAt = reviewed && config.key !== 'birthday' && record.reviewedAt ? `<div><dt>审核时间</dt><dd><time>${esc(record.reviewedAt)}</time></dd></div>` : '';
      const refundRows = config.key === 'presale' && record.paymentStatus === 'refunded' ? `<div><dt>退款操作人</dt><dd>${esc(record.refundOperator || '店员')}</dd></div><div><dt>退款时间</dt><dd><time>${esc(record.refundedAt || '未记录')}</time></dd></div>` : '';
      const orderLabel = config.timeLabel || (config.key === 'special' ? '提交时间' : '申请时间');
      const orderTimeRow = config.key === 'lottery' ? '' : `<div><dt>${orderLabel}</dt><dd><time>${esc(record.orderedAt)}</time></dd></div>`;
      const auditMetaRows = `${reviewerRows}${orderTimeRow}${reviewedAt}${refundRows}`;
      const subject = record.actorType === 'store'
        ? `<div class="mss-freegift-member mss-activity-store-subject"><span class="mss-freegift-avatar">${icon('store')}</span><div><span class="mss-freegift-member-name"><b>${esc(record.actor)}</b><em>${esc(record.level)}</em></span><small>门店特价活动申请</small></div></div>`
        : `<div class="mss-freegift-member"><span class="mss-freegift-avatar">${esc(record.avatar)}</span><div><span class="mss-freegift-member-name"><b>${esc(record.actor)}</b>${activityMemberLevel(record,true)}</span><small>${esc(record.phone)}</small></div>${config.supportsContact === false ? '' : `<button type="button" class="mss-freegift-contact" data-activity-contact>${icon('phone')}<span>联系</span></button>`}</div>`;
      const rejection = activityRejectionHTML(record);
      return `<article class="mss-freegift-card mss-activity-card${STATUS_CLASSES[record.status]}" data-activity-record-id="${esc(record.id)}" data-activity-status="${record.status}">
        <div class="mss-freegift-card-main">
          <header class="mss-freegift-card-head"><em class="mss-freegift-state">${activityStatusLabel(record)}</em><div class="mss-activity-card-head-meta"><small>${esc(config.requestName)}</small>${activityPaymentBadgeHTML(config, record)}</div><button type="button" class="mss-freegift-more" data-activity-more aria-label="打开${esc(record.title)}的更多操作" aria-haspopup="dialog" aria-expanded="false">${icon('ellipsis')}</button></header>
          <p class="mss-audit-application-id">申请编号：<b>${esc(record.id)}</b></p>
          <div class="mss-freegift-product mss-activity-product"><span>${icon(record.productIcon || config.icon)}</span><div><b>${esc(record.title)}</b><small>${esc(record.subtitle)}</small></div></div>
          ${subject}
          ${record.actorType==='store'&&record.memberProfile?`<div class="mss-freegift-member"><span class="mss-freegift-avatar">${esc(record.memberProfile.actor.slice(0,1))}</span><div><span class="mss-freegift-member-name"><b>${esc(record.memberProfile.actor)}</b>${activityMemberLevel(record.memberProfile,true)}</span><small>${esc(record.memberProfile.phone)}</small></div></div>`:''}
          <div class="mss-freegift-member-tags"${record.actorType === 'member' ? ' aria-label="会员类型、等级与状态"' : ' aria-label="申请类型与会员状态"'}>${record.actorType === 'member' ? activityMemberTagChips(record, false) : `<span class="is-type">${esc(memberForReview(record).memberType)}</span>`+record.tags.map(tag => `<span class="is-region">${esc(tag)}</span>`).join('')}${activityMemberStatusChips(record)}</div>
          <p class="mss-freegift-member-store">${record.storeLine.map(item => `<span>${esc(item)}</span>`).join('')}</p>
          ${config.supportsMemberAlerts && record.actorType === 'member' ? activityFollowInfoHTML(record) : ''}
          <dl class="mss-activity-decision" aria-label="关键核验信息">${rowsHTML(record.decisionRows)}</dl>
          ${record.paymentStatus==='refunded'?presaleRefundHTML(config, record):''}
          ${auditMetaRows ? `<dl class="mss-freegift-audit-meta" aria-label="申请与审核信息">${auditMetaRows}</dl>` : ''}
          ${config.recordingOnlyFold || record.systemRejected ? rejection : ''}
          ${config.supportsCalls && !config.callSummaryInFoldOnly ? `<dl class="mss-freegift-call-summary" aria-label="通话摘要">${renderActivityCallSummary(record)}</dl>` : ''}
          ${record.status === 'pending' ? `<div class="mss-freegift-actions"><button type="button" data-activity-action="rejected" aria-haspopup="dialog">拒绝</button><button type="button" class="is-primary" data-activity-action="approved" aria-haspopup="dialog">${esc(config.approveAction || '通过审核')}</button></div>` : ''}
        </div>
        ${activityFoldHTML(config, record, { rejection: record.systemRejected ? '' : rejection, includeDescription: true })}
      </article>`;
    }

    function showProfessionalPanel(frame, trigger, title, subtitle, content, footer = '', isFilters = false) {
      const phone = frame.querySelector('.mss-phone');
      const layer = document.createElement('div');
      layer.className = 'mss-fq-layer mss-activity-query-layer';
      layer.innerHTML = `<button type="button" class="mss-fq-shade" tabindex="-1" aria-label="关闭${esc(title)}"></button><aside class="mss-fq-panel${isFilters ? ' is-filters' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header class="mss-fq-panel-head"><div><h3>${esc(title)}</h3><p>${esc(subtitle)}</p></div><button type="button" class="mss-fq-icon-button" data-aq-panel-close aria-label="关闭${esc(title)}">${icon('x')}</button></header><div class="mss-fq-panel-body">${content}</div>${footer ? `<footer class="mss-fq-panel-foot">${footer}</footer>` : ''}</aside>`;
      const background = [...phone.children].map(item => [item, item.inert]);
      background.forEach(([item]) => { item.inert = true; });
      phone.appendChild(layer);
      trigger?.setAttribute('aria-expanded', 'true');
      let closed = false;
      const close = (restoreFocus = true) => {
        if (closed) return;
        closed = true;
        layer.remove();
        background.forEach(([item, inert]) => { item.inert = inert; });
        trigger?.setAttribute('aria-expanded', 'false');
        if (restoreFocus && trigger?.isConnected) trigger.focus({ preventScroll: true });
      };
      layer.querySelector('[data-aq-panel-close]').addEventListener('click', () => close());
      layer.querySelector('.mss-fq-shade').addEventListener('click', () => close());
      layer.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
        if (event.key !== 'Tab') return;
        const focusable = [...layer.querySelectorAll('aside button, aside input, aside select')].filter(item => !item.disabled && item.getClientRects().length);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      });
      refreshIcons();
      layer.querySelector('[data-aq-panel-close]').focus({ preventScroll: true });
      return { layer, close };
    }

    const servicePersonHistoryHTML = record => {
      const history = record.servicePersonHistory || [];
      return history.length ? history.map(item => `<article class="mss-service-person-history-item"><div><b>${esc(item.from)}</b><span aria-hidden="true">→</span><b>${esc(item.to)}</b></div><small>${esc(item.changedAt)} · 操作人：${esc(item.operator)}</small><small>更改原因：${esc(item.reason)}</small></article>`).join('') : '<p class="mss-service-person-history-empty">暂无服务人员更改记录</p>';
    };
    function openServicePersonHistory(frame, record, trigger) {
      if (!record) return false;
      const content = `<section class="mss-service-person-history"><header><b>历史服务关系</b><small>按更改时间倒序</small></header><div>${servicePersonHistoryHTML(record)}</div></section>`;
      showProfessionalPanel(frame, trigger, '服务人员更改记录', `${record.actor} · 当前：${record.servicePerson || '未指定'}`, content, '<button type="button" class="is-primary" data-service-person-history-close>关闭</button>').layer.querySelector('[data-service-person-history-close]').addEventListener('click', event => event.currentTarget.closest('.mss-fq-layer').querySelector('[data-aq-panel-close]').click());
      return true;
    }
    function openServicePersonEditor(frame, record, trigger, onSave) {
      if (!record) return false;
      let selected = record.servicePerson || '';
      const options = activityServicePeople.map(person => `<button type="button" data-service-person-choice="${esc(person)}" class="${person === selected ? 'is-active' : ''}" aria-pressed="${String(person === selected)}"><span>${esc(person.slice(0, 1))}</span><b>${esc(person)}</b><i aria-hidden="true">✓</i></button>`).join('');
      const content = `<p class="mss-service-person-notice">服务人员用于确认本次到店服务和佣金归属，更改后会保留原人员及操作记录。</p><div class="mss-service-person-current"><span>当前服务人员</span><b>${esc(record.servicePerson || '未指定')}</b></div><div class="mss-service-person-options" role="radiogroup" aria-label="选择服务人员">${options}</div><section class="mss-service-person-history"><header><b>最近更改记录</b><small>保存后自动留痕</small></header><div data-service-person-history-list>${servicePersonHistoryHTML(record)}</div></section>`;
      const { layer, close } = showProfessionalPanel(frame, trigger, '更改服务人员', `${record.actor} · ${record.id}`, content, '<button type="button" data-service-person-cancel>取消</button><button type="button" class="is-primary" data-service-person-save disabled>确认更改</button>');
      const save = layer.querySelector('[data-service-person-save]');
      layer.querySelectorAll('[data-service-person-choice]').forEach(button => button.addEventListener('click', () => {
        selected = button.dataset.servicePersonChoice;
        layer.querySelectorAll('[data-service-person-choice]').forEach(item => { const active = item === button; item.classList.toggle('is-active', active); item.setAttribute('aria-pressed', String(active)); });
        save.disabled = selected === (record.servicePerson || '');
      }));
      layer.querySelector('[data-service-person-cancel]').addEventListener('click', () => close());
      save.addEventListener('click', () => {
        if (!selected || selected === (record.servicePerson || '')) return;
        const now = new Date();
        const pad = value => String(value).padStart(2, '0');
        const changedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        record.servicePersonHistory = record.servicePersonHistory || [];
        record.servicePersonHistory.unshift({ from: record.servicePerson || '未指定', to: selected, operator: '周店长', changedAt, reason: '人工更正服务人员' });
        globalThis.StoreOps?.logChange(record,'服务人员',record.servicePerson,selected,'review');
        record.servicePerson = selected;
        close(false);
        onSave?.();
        showToast(`服务人员已更改为${selected}`);
      });
      return true;
    }

    function openOtherPush(config, frame, record, trigger) {
      if (!config.supportsCalls || !record) return false;
      const member = memberForReview(record) || {};
      const name = member.actor || member.name || record.actor || '会员';
      const phone = member.phone || record.phone || '手机号未记录';
      const pushLabel = pushLabelFor(config.requestName);
      const history = pushHistoryFor(record, config.requestName);
      const recordsHTML = history.map(item => `<article class="mss-other-push-record" data-other-push-record role="listitem"><header><span>${icon(item.icon)}</span><div><b>${esc(item.channel)}</b><small>${esc(item.content)}</small></div></header><dl><div><dt>发送时间</dt><dd>${esc(item.sentAt)}</dd></div><div><dt>状态</dt><dd><strong class="is-${item.status === '成功' ? 'success' : 'failed'}">${esc(item.status)}</strong></dd></div><div><dt>发送结果</dt><dd>${esc(item.result)}</dd></div></dl></article>`).join('');
      const historyHTML = history.length ? `<div class="mss-other-push-records" role="list">${recordsHTML}</div>` : `<div class="mss-other-push-empty" role="status">${icon('inbox')}<b>暂无推送记录</b><span>本次审核周期内没有${esc(pushLabel)}记录</span></div>`;
      const content = `<section class="mss-other-push" aria-label="其他推送记录查询"><p class="mss-other-push-scope">${icon('info')}<span>此处仅显示本次审核周期内的${esc(pushLabel)}记录。</span></p><dl class="mss-other-push-target"><div><dt>接收会员</dt><dd>${esc(name)}</dd></div><div><dt>登记号码</dt><dd>${esc(phone)}</dd></div><div><dt>申请编号</dt><dd>${esc(record.id || '未关联申请单号')}</dd></div></dl><div class="mss-other-push-list-head"><b>${esc(pushLabel)}记录</b><span>${history.length ? `共 ${history.length} 条` : '本周期内'}</span></div>${historyHTML}</section>`;
      const { layer, close } = showProfessionalPanel(frame, trigger, '其他推送记录', `${name} · ${pushLabel}`, content, '<button type="button" class="is-primary" data-other-push-close>关闭</button>');
      layer.classList.add('is-other-push');
      layer.querySelector('[data-other-push-close]').addEventListener('click', () => close());
      return true;
    }

    function openPresaleRefund(config, frame, record, trigger, onRefund) {
      if (!canRefundPresaleOrder(config, record)) return false;
      const amount = formatRevenue(record.paidAmount);
      const content = `<section class="mss-presale-refund-panel" aria-label="预售订单退款确认"><p class="mss-presale-refund-notice">${icon('info')}<span>顾客须本人到店，由店员核对会员及订单后办理退款。</span></p><dl class="mss-freegift-audit-meta"><div><dt>预售订单</dt><dd>${esc(record.id)}</dd></div><div><dt>付款价格</dt><dd class="is-emphasis">¥${esc(amount)}</dd></div><div><dt>付款方式</dt><dd>${esc(record.paymentChannel || '微信支付')}</dd></div><div><dt>退款金额</dt><dd class="is-emphasis">¥${esc(amount)}</dd></div><div><dt>退款方式</dt><dd>原路退回微信零钱</dd></div></dl><label class="mss-presale-refund-check"><input type="checkbox" data-presale-refund-arrival><span>已确认顾客本人到店并申请退款</span></label></section>`;
      const footer = '<button type="button" data-presale-refund-cancel>取消</button><button type="button" class="is-primary" data-presale-refund-confirm disabled>确认退款</button>';
      const { layer, close } = showProfessionalPanel(frame, trigger, '办理预售退款', `${record.actor} · ${record.title}`, content, footer);
      layer.classList.add('is-presale-refund');
      const checkbox = layer.querySelector('[data-presale-refund-arrival]');
      const confirm = layer.querySelector('[data-presale-refund-confirm]');
      checkbox.addEventListener('change', () => { confirm.disabled = !checkbox.checked; });
      layer.querySelector('[data-presale-refund-cancel]').addEventListener('click', () => close());
      confirm.addEventListener('click', () => {
        if (!refundPresaleOrder(record, { confirmedInStore: checkbox.checked })) return;
        close(false);
        onRefund();
        showToast(`退款成功，¥${amount} 已原路退回微信零钱`);
      });
      return true;
    }

    const optionValues = (config, group) => {
      const values = stateFor(config).records.flatMap(record => recordValues(record, group.source));
      return [...new Set(values.filter(Boolean))];
    };
    const queryStatusClass = status => status === 'approved' ? ' is-approved' : status === 'rejected' ? ' is-rejected' : '';
    const queryChoiceHTML = (group, value, selected, count) => `<button type="button" data-aq-choice data-aq-group="${esc(group.key)}" data-aq-value="${esc(value)}" ${value ? '' : 'data-clear-choice '}class="${selected ? 'is-active' : ''}" aria-pressed="${String(selected)}"><span class="mss-fq-choice-copy"><span class="mss-fq-choice-label">${esc(group.key === 'calendar' && value ? calendarLabel(value) : (value || '不限'))}</span><small>${count} 条</small></span><span class="mss-fq-choice-check" aria-hidden="true">✓</span></button>`;
    function queryGroupHTML(config, queryState, allGroups, group, extra = false) {
      const selected = queryState.selections[group.key] || [];
      const records = stateFor(config).records;
      const countFor = value => filterQueryRecords(records, { ...queryState, selections: { ...queryState.selections, [group.key]: value ? [value] : [] } }, allGroups).length;
      return `<section class="mss-activity-query-primary-group${extra ? ' mss-fq-extra-level' : ''}"><h3>${extra ? `${esc(group.title)}（可多选）` : `选择${esc(group.title)}`}</h3><p>${extra ? '同组匹配任意等级，数量随当前条件变化。' : '可多选，同组匹配任意一项；数量随其他查询条件变化。'}</p><div class="mss-fq-choices mss-fq-multi-grid">${queryChoiceHTML(group, '', !selected.length, countFor(''))}${optionValues(config, group).map(value => queryChoiceHTML(group, value, selected.includes(value), countFor(value))).join('')}</div></section>`;
    }
    const queryCriteriaHTML = (groups, queryState) => {
      const tags = groups.flatMap(group => (queryState.selections[group.key] || []).map(value => `<button type="button" class="mss-fq-tag" data-aq-remove data-aq-group="${esc(group.key)}" data-aq-value="${esc(value)}">${esc(group.title)}：${esc(group.key === 'calendar' ? calendarLabel(value) : value)}${icon('x')}</button>`));
      return tags.length ? tags.join('') : '<span>未限制条件 · 可组合缩小范围</span>';
    };
    function queryCardHTML(config, record, modeKey = 'advanced') {
      const avatar = record.actorType === 'store' ? icon('store') : esc(record.avatar);
      const zombieStatusTag = config.key === 'birthday' && modeKey === 'activity'
        ? `<span class="is-zombie">僵尸粉状态：${esc(record.activity || '未记录')}</span>`
        : '';
      const claimEntryRow = record.decisionRows.find(row => row[0] === '领取入口');
      const queryDecisionRows = [...record.decisionRows.filter(row => row[0] !== '领取入口').slice(0, 2), ...(claimEntryRow ? [claimEntryRow] : [])];
      return `<article class="mss-fq-result-card mss-freegift-card mss-activity-query-card${STATUS_CLASSES[record.status]}">
        <div class="mss-freegift-card-main">
          <header class="mss-fq-result-head"><span class="mss-fq-avatar">${avatar}</span><div class="mss-fq-result-name"><b>${esc(record.actor)}</b><small>${esc(record.phone || record.level)}</small></div><div class="mss-fq-review-stack"><em class="mss-fq-review${queryStatusClass(record.status)}">${activityStatusLabel(record)}</em>${activityPaymentBadgeHTML(config, record)}</div></header>
          <p class="mss-audit-application-id">申请编号：<b>${esc(record.id)}</b></p>
          <div class="mss-fq-result-tags">${record.actorType === 'member' ? activityMemberTagChips(record) : `${record.tags.map((tag, index) => `<span class="${index ? 'is-level' : ''}">${esc(tag)}</span>`).join('')}${activityMemberStatusChips(record)}`}${zombieStatusTag}</div>
          <div class="mss-freegift-product mss-activity-product"><span>${icon(record.productIcon || config.icon)}</span><div><b>${esc(record.title)}</b><small>${esc(record.subtitle)}</small></div></div>
          <dl class="mss-activity-decision">${rowsHTML(queryDecisionRows)}</dl>
          ${record.systemRejected ? activityRejectionHTML(record) : ''}
          ${config.supportsCalls && !config.callSummaryInFoldOnly ? `<dl class="mss-freegift-call-summary" aria-label="通话摘要">${renderActivityCallSummary(record)}</dl>` : ''}
        </div>
        ${activityFoldHTML(config, record, { title: config.supportsCalls ? '查看完整申请与通话信息' : '查看完整申请信息' })}
      </article>`;
    }

    function openQueryFilterPanel(config, frame, trigger, queryState, allGroups, update, hiddenKeys = []) {
      const draft = Object.fromEntries(allGroups.map(group => [group.key, [...(queryState.selections[group.key] || [])]]));
      const birthdayMonthLauncher = config.key === 'birthday' && !hiddenKeys.includes('birthdayMonth');
      const visibleGroups = allGroups.filter(group => !hiddenKeys.includes(group.key) && !(birthdayMonthLauncher && ['calendar', 'birthdayMonth'].includes(group.key)));
      const standardGroupHTML = group => `<fieldset class="mss-fq-filter-group"><legend>${esc(group.title)}<small>可多选</small></legend><div class="mss-fq-choices mss-fq-multi-grid" data-aq-filter-group="${esc(group.key)}">${queryChoiceHTML(group, '', !draft[group.key].length, stateFor(config).records.length)}${optionValues(config, group).map(value => queryChoiceHTML(group, value, draft[group.key].includes(value), stateFor(config).records.filter(record => recordValues(record, group.source).includes(value)).length)).join('')}</div></fieldset>`;
      const birthdayMonthLauncherHTML = `<fieldset class="mss-fq-filter-group mss-birthday-month-launcher"><legend>生日月份<small>弹窗选择</small></legend><button type="button" data-aq-birthday-month-open aria-haspopup="dialog"><span><b>选择阳历 / 阴历月份</b><small data-aq-birthday-month-summary></small></span>${icon('chevron-right')}</button></fieldset>`;
      const groupContent = allGroups.map(group => {
        if(group.key==='orderYear'){
          const years=[...new Set(stateFor(config).records.map(r=>String(r.orderedAt||'').slice(0,4)).filter(Boolean))].sort().reverse();
          return `<fieldset class="mss-fq-filter-group"><legend>申请年份</legend><select data-bd-year><option value="">全部年份</option>${years.map(y=>`<option ${draft.orderYear?.includes(y)?'selected':''} value="${esc(y)}">${esc(y)} 年</option>`).join('')}</select></fieldset>`;
        }
        if (hiddenKeys.includes(group.key)) return '';
        if (birthdayMonthLauncher && group.key === 'calendar') return '';
        if (birthdayMonthLauncher && group.key === 'birthdayMonth') return birthdayMonthLauncherHTML;
        return standardGroupHTML(group);
      }).join('');
      const { layer, close } = showProfessionalPanel(frame, trigger, '组合筛选', '每个条件均可多选', `<p class="mss-fq-filter-rule">同组条件匹配任意一项，不同条件之间取交集；未选择的条件不限制结果。</p>${groupContent}`, '<button type="button" data-aq-filter-reset>重置</button><button type="button" class="is-primary" data-aq-filter-apply>查看申请</button>', true);
      const sync = () => {
        layer.querySelectorAll('[data-aq-filter-group]').forEach(groupElement => {
          const values = draft[groupElement.dataset.aqFilterGroup] || [];
          groupElement.querySelectorAll('[data-aq-choice]').forEach(button => {
            const value = button.dataset.aqValue;
            const active = value ? values.includes(value) : !values.length;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
          });
        });
        const monthSummary = layer.querySelector('[data-aq-birthday-month-summary]');
        if (monthSummary) monthSummary.textContent = draft.birthdayMonth?.length ? `已选：${draft.birthdayMonth.join('、')}` : '先选阳历或阴历，再选择月份';
      };
      layer.querySelector('.mss-fq-panel-body').addEventListener('click', event => {
        const button = event.target.closest('[data-aq-choice]');
        if (!button) return;
        const key = button.dataset.aqGroup, value = button.dataset.aqValue;
        draft[key] = nextQuerySelection(key, draft[key] || [], value);
        sync();
      });
      layer.querySelector('[data-aq-birthday-month-open]')?.addEventListener('click', () => {
        queryState.selections = Object.fromEntries(Object.entries(draft).map(([key, values]) => [key, [...values]]));
        close(false);
        openBirthdayMonthPanel(config, frame, trigger, queryState, allGroups, update);
      });
      const year=layer.querySelector('[data-bd-year]');
      if(year)year.onchange=()=>{draft.orderYear=year.value?[year.value]:[];sync()};
      layer.querySelector('[data-aq-filter-reset]').addEventListener('click', () => {
        if(year)year.value='';
        visibleGroups.forEach(group => { draft[group.key] = []; });
        if (birthdayMonthLauncher) { draft.birthdayMonth = []; draft.calendar = []; }
        sync();
      });
      layer.querySelector('[data-aq-filter-apply]').addEventListener('click', () => {
        queryState.selections = Object.fromEntries(Object.entries(draft).map(([key, values]) => [key, [...values]]));
        close();
        update();
      });
      sync();
    }

    function openBirthdayMonthPanel(config, frame, trigger, queryState, allGroups, update) {
      const records = stateFor(config).records;
      const draft = Object.fromEntries(allGroups.map(group => [group.key, [...(queryState.selections[group.key] || [])]]));
      draft.birthdayMonth ||= [];
      draft.calendar = [];
      let calendarView = draft.birthdayMonth.find(value => value.startsWith('阴历')) ? '阴历' : '阳历';
      const content = `<section class="mss-birthday-month-picker" aria-label="生日月份选择"><div class="mss-birthday-calendar-tabs" role="tablist" aria-label="选择生日历法"><button type="button" role="tab" data-aq-calendar-view="阳历">阳历（新历）</button><button type="button" role="tab" data-aq-calendar-view="阴历">阴历</button></div><p>月份可多选；阳历和阴历月份可以组合查询。</p><div class="mss-birthday-month-grid" data-aq-month-grid></div><div class="mss-birthday-month-selected" data-aq-month-selected aria-live="polite"></div><button type="button" class="mss-birthday-month-more" data-aq-birthday-more>继续添加会员等级等条件 ${icon('chevron-right')}</button></section>`;
      const { layer, close } = showProfessionalPanel(frame, trigger, '选择生日月份', '先选阳历或阴历，再选择月份', content, '<button type="button" data-aq-birthday-reset>清除月份</button><button type="button" class="is-primary" data-aq-birthday-apply>查看申请</button>');
      layer.classList.add('is-birthday-month');
      const resultCount = value => filterQueryRecords(records, { ...queryState, selections: { ...draft, birthdayMonth: [value], calendar: [] } }, allGroups).length;
      const render = () => {
        layer.querySelectorAll('[data-aq-calendar-view]').forEach(button => {
          const active = button.dataset.aqCalendarView === calendarView;
          button.classList.toggle('is-active', active);
          button.setAttribute('aria-selected', String(active));
          button.tabIndex = active ? 0 : -1;
        });
        layer.querySelector('[data-aq-month-grid]').innerHTML = birthdayMonthOptions(calendarView).map(option => {
          const selected = draft.birthdayMonth.includes(option.value);
          return `<button type="button" data-aq-month-value="${esc(option.value)}" class="${selected ? 'is-active' : ''}" aria-pressed="${String(selected)}"><span>${esc(option.label)}</span><small>${resultCount(option.value)} 条</small><i aria-hidden="true">✓</i></button>`;
        }).join('');
        layer.querySelector('[data-aq-month-selected]').innerHTML = draft.birthdayMonth.length ? `<b>已选 ${draft.birthdayMonth.length} 个：</b><span>${draft.birthdayMonth.map(esc).join('、')}</span>` : '<span>暂未选择月份，将显示全部生日申请</span>';
        refreshIcons();
      };
      const applyMonths = () => {
        queryState.selections = { ...queryState.selections, birthdayMonth: [...draft.birthdayMonth], calendar: [] };
        update();
      };
      layer.querySelector('.mss-birthday-calendar-tabs').addEventListener('click', event => {
        const button = event.target.closest('[data-aq-calendar-view]');
        if (!button) return;
        calendarView = button.dataset.aqCalendarView;
        render();
      });
      layer.querySelector('[data-aq-month-grid]').addEventListener('click', event => {
        const button = event.target.closest('[data-aq-month-value]');
        if (!button) return;
        draft.birthdayMonth = nextQuerySelection('birthdayMonth', draft.birthdayMonth, button.dataset.aqMonthValue);
        render();
      });
      layer.querySelector('[data-aq-birthday-reset]').addEventListener('click', () => { draft.birthdayMonth = []; render(); });
      layer.querySelector('[data-aq-birthday-apply]').addEventListener('click', () => { applyMonths(); close(); });
      layer.querySelector('[data-aq-birthday-more]').addEventListener('click', () => {
        applyMonths();
        close(false);
        openQueryFilterPanel(config, frame, trigger, queryState, allGroups, update, ['birthdayMonth', 'calendar']);
      });
      render();
    }

    function openProfessionalNavigation(config, frame, trigger) {
      const menu = professionalMenus[config.key];
      const tiles = menu.tiles.map(([key, title, iconName, subtitle]) => `<button type="button" data-aq-mode="${esc(key)}"><span>${icon(iconName)}</span><div><b>${esc(title)}</b><small>${esc(subtitle)}</small></div></button>`).join('');
      const setting = canReviewCommission ? professionalSettingMenus[config.key] : null;
      const settingSection = setting ? `<section class="mss-seat-nav-complete mss-seat-nav-settings"><header><strong>设置</strong><small>所有修改与条件设置统一放在导航最底部</small></header><div class="mss-seat-nav-grid"><button type="button" data-aq-setting><span>${icon(setting[1])}</span><div><b>${esc(setting[0])}</b><small>${esc(setting[2])}</small></div></button></div></section>` : '';
      const { layer, close } = showProfessionalPanel(frame, trigger, '专业查询', menu.subtitle, `<button type="button" class="mss-fq-nav-feature" data-aq-mode="advanced"><span>${icon('sliders-horizontal')}</span><div><b>高级组合查询</b><small>${esc(menu.advancedText)}</small></div>${icon('chevron-right')}</button><h4 class="mss-fq-nav-heading">专属查询页面</h4><div class="mss-fq-nav-grid">${tiles}</div><p class="mss-fq-nav-note">${esc(menu.note)}</p>${settingSection}`);
      layer.querySelectorAll('[data-aq-mode]').forEach(button => button.addEventListener('click', () => {
        const mode = button.dataset.aqMode;
        close(false);
        if (config.key === 'lottery' && mode === 'activityHistory') { openLotteryActivityHistory(config); return; }
        if (config.key === 'lottery' && mode === 'inventory') { openLotteryInventory(config); return; }
        openQueryPage(config, mode, mode === 'advanced');
      }));
      layer.querySelector('[data-aq-setting]')?.addEventListener('click', () => {
        close(false);
        openSetting?.(setting[0], true, config.kind);
      });
    }

    function openLotteryInventory(config) {
      let search = '';
      let status = '';
      const frame = runtimeFrame('audit', 'runtime-lottery-inventory', `<section class="mss-phone mss-fq-phone mss-activity-query-phone mss-lottery-inventory-phone" aria-label="奖品库存查询"><header class="mss-fq-header mss-fq-query-header"><button type="button" class="mss-fq-icon-button mss-fq-query-back" data-lottery-inventory-back aria-label="返回${esc(config.title)}">${icon('chevron-left')}<span>返回</span></button><div><small>${esc(config.title)} · 当前活动</small><h2>奖品库存查询</h2></div><button type="button" class="mss-fq-icon-button" data-lottery-inventory-nav aria-label="打开专业查询导航" aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button></header><main class="mss-fq-body"><div class="mss-fq-intro"><span>查看当前抽奖活动各门店奖品库存，审核占用会从可用库存中扣除。</span><em>实时库存示例</em></div><div class="mss-fq-search-row mss-lottery-inventory-search"><label>${icon('search')}<input type="search" data-lottery-inventory-search placeholder="搜索奖品、奖项、SKU或门店" aria-label="搜索奖品库存"></label></div><nav class="mss-fq-status mss-lottery-inventory-status" aria-label="库存状态"><button type="button" class="is-active" data-lottery-inventory-status="">全部</button><button type="button" data-lottery-inventory-status="available">库存充足</button><button type="button" data-lottery-inventory-status="low">库存紧张</button><button type="button" data-lottery-inventory-status="out">已缺货</button></nav><dl class="mss-lottery-inventory-overview" aria-label="库存汇总"><div><dt>库存总量</dt><dd data-lottery-stock-total></dd></div><div><dt>审核占用</dt><dd data-lottery-stock-reserved></dd></div><div><dt>当前可用</dt><dd data-lottery-stock-available></dd></div></dl><div class="mss-fq-result-count"><b data-lottery-inventory-count role="status" aria-live="polite"></b><span>按奖品与门店展示</span></div><section class="mss-fq-results mss-lottery-inventory-list" data-lottery-inventory-list></section></main></section>`);
      const renderInventory = () => {
        const records = filterLotteryInventory(lotteryInventoryRecords, search, status);
        frame.querySelector('[data-lottery-stock-total]').textContent = `${records.reduce((sum, record) => sum + record.total, 0)} 份`;
        frame.querySelector('[data-lottery-stock-reserved]').textContent = `${records.reduce((sum, record) => sum + record.reserved, 0)} 份`;
        frame.querySelector('[data-lottery-stock-available]').textContent = `${records.reduce((sum, record) => sum + record.available, 0)} 份`;
        frame.querySelector('[data-lottery-inventory-count]').textContent = `库存记录 · ${records.length} 条`;
        frame.querySelector('[data-lottery-inventory-list]').innerHTML = records.length ? records.map(record => {
          const stockStatus = lotteryInventoryStatus(record);
          const statusLabel = stockStatus === 'out' ? '已缺货' : stockStatus === 'low' ? '库存紧张' : '库存充足';
          return `<article class="mss-lottery-inventory-card is-${stockStatus}"><header><span>${icon('package-search')}</span><div><b>${esc(record.prize)}</b><small>${esc(record.tier)} · SKU ${esc(record.sku)}</small></div><em>${statusLabel}</em></header><p>${icon('store')}<b>${esc(record.store)}</b><small>更新于 ${esc(record.updatedAt)}</small></p><dl><div><dt>总库存</dt><dd>${record.total}</dd></div><div><dt>审核占用</dt><dd>${record.reserved}</dd></div><div><dt>已领取</dt><dd>${record.claimed}</dd></div><div><dt>可用库存</dt><dd>${record.available}</dd></div></dl></article>`;
        }).join('') : '<div class="mss-fq-empty"><b>暂无符合条件的库存记录</b><p>可调整库存状态或清空搜索关键词后重试。</p></div>';
        refreshIcons();
      };
      const returnToAudit = () => {
        const audit = root.querySelector(`[data-flow-kind="${config.kind}"]`);
        if (audit) showFrame(audit); else open(config.title);
        root.querySelector(`[data-flow-kind="${config.kind}"] [data-activity-pro-open]`)?.focus({ preventScroll: true });
      };
      frame.querySelector('[data-lottery-inventory-back]').addEventListener('click', returnToAudit);
      frame.querySelector('[data-lottery-inventory-nav]').addEventListener('click', event => openProfessionalNavigation(config, frame, event.currentTarget));
      frame.querySelector('[data-lottery-inventory-search]').addEventListener('input', event => { search = event.currentTarget.value; renderInventory(); });
      frame.querySelectorAll('[data-lottery-inventory-status]').forEach(button => button.addEventListener('click', () => {
        status = button.dataset.lotteryInventoryStatus;
        frame.querySelectorAll('[data-lottery-inventory-status]').forEach(item => item.classList.toggle('is-active', item === button));
        renderInventory();
      }));
      frame.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); returnToAudit(); } });
      renderInventory();
      showFrame(frame);
      frame.querySelector('[data-lottery-inventory-back]').focus({ preventScroll: true });
    }
    function openLotteryActivityHistory(config) {
      const frame = runtimeFrame('audit', 'runtime-lottery-activity-history', `<section class="mss-phone mss-fq-phone mss-activity-query-phone mss-lottery-history-phone" aria-label="历史抽奖活动记录"><header class="mss-fq-header mss-fq-query-header"><button type="button" class="mss-fq-icon-button mss-fq-query-back" data-lottery-history-back aria-label="返回${esc(config.title)}">${icon('chevron-left')}<span>返回</span></button><div><small>${esc(config.title)} · 活动档案</small><h2>历史抽奖活动记录</h2></div><button type="button" class="mss-fq-icon-button" data-lottery-history-nav aria-label="打开专业查询导航" aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button></header><main class="mss-fq-body"><div class="mss-fq-intro"><span>活动到期后自动结束并归档，历史活动仅供查询。</span><em>共10次活动</em></div><div class="mss-fq-search-row mss-lottery-history-search"><label>${icon('search')}<input type="search" data-lottery-history-search placeholder="搜索活动名称或活动编号" aria-label="搜索历史抽奖活动"></label></div><div class="mss-fq-result-count"><b data-lottery-history-count role="status" aria-live="polite"></b><span>按结束时间倒序</span></div><section class="mss-fq-results mss-lottery-history-list" data-lottery-history-list></section></main></section>`);
      const renderHistory = () => {
        const term = normalized(frame.querySelector('[data-lottery-history-search]').value);
        const activities = lotteryActivityHistory.filter(activity => !term || normalized(`${activity.id} ${activity.title} ${activity.period}`).includes(term));
        frame.querySelector('[data-lottery-history-count]').textContent = `历史活动 · ${activities.length} 个`;
        frame.querySelector('[data-lottery-history-list]').innerHTML = activities.length ? activities.map(activity => `<button type="button" class="mss-lottery-history-card" data-lottery-history-open="${esc(activity.id)}" aria-label="查看${esc(activity.title)}历史档案"><header><span>${icon('archive')}</span><div><b>${esc(activity.title)}</b><small>${esc(activity.id)}</small></div><em>已自动结束</em></header><dl><div><dt>活动周期</dt><dd>${esc(activity.period)}</dd></div><div><dt>归档时间</dt><dd>${esc(activity.endedAt)}</dd></div></dl><div class="mss-lottery-history-stats"><span>参与 <b>${activity.participants}</b> 人</span><span>中奖 <b>${activity.winners}</b> 人</span><span>已领取 <b>${activity.claimed}</b> 人</span></div><footer><span>查看历史活动详情</span>${icon('chevron-right')}</footer></button>`).join('') : `<div class="mss-fq-empty"><b>未找到历史活动</b><p>可清空活动名称或编号后重试。</p></div>`;
        frame.querySelectorAll('[data-lottery-history-open]').forEach(button => button.addEventListener('click', () => {
          const activity = lotteryActivityHistory.find(item => item.id === button.dataset.lotteryHistoryOpen);
          if (activity) openLotteryActivityHistoryDetail(config, activity, frame, button);
        }));
        refreshIcons();
      };
      const returnToAudit = () => {
        const audit = root.querySelector(`[data-flow-kind="${config.kind}"]`);
        if (audit) showFrame(audit); else open(config.title);
        root.querySelector(`[data-flow-kind="${config.kind}"] [data-activity-pro-open]`)?.focus({ preventScroll: true });
      };
      frame.querySelector('[data-lottery-history-back]').addEventListener('click', returnToAudit);
      frame.querySelector('[data-lottery-history-nav]').addEventListener('click', event => openProfessionalNavigation(config, frame, event.currentTarget));
      frame.querySelector('[data-lottery-history-search]').addEventListener('input', renderHistory);
      frame.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); returnToAudit(); } });
      renderHistory();
      showFrame(frame);
      frame.querySelector('[data-lottery-history-back]').focus({ preventScroll: true });
    }

    function openLotteryActivityHistoryDetail(config, activity, historyFrame, trigger) {
      let roster = 'winners';
      let claimStatus = '';
      let search = '';
      const preview = lotteryHistoryPreviewRecords(activity);
      const unclaimed = Math.max(0, activity.winners - activity.claimed);
      const undrawn = Math.max(0, activity.participants - activity.winners);
      const frame = runtimeFrame('audit', 'runtime-lottery-activity-history-detail', `
        <section class="mss-phone mss-fq-phone mss-activity-query-phone mss-lottery-history-detail-phone" aria-label="${esc(activity.title)}历史活动详情">
          <header class="mss-fq-header mss-fq-query-header mss-lottery-history-detail-header">
            <button type="button" class="mss-fq-icon-button mss-fq-query-back" data-lottery-history-detail-back aria-label="返回历史抽奖活动记录">${icon('chevron-left')}<span>返回</span></button>
            <div><small>历史抽奖活动 · 只读档案</small><h2>${esc(activity.title)}</h2></div>
            <span class="mss-lottery-history-head-state">历史记录</span>
          </header>
          <main class="mss-fq-body">
            <section class="mss-lottery-history-archive-banner">${icon('archive')}<div><b>活动已自动结束</b><small>归档于 ${esc(activity.endedAt)}，以下数据为活动结束时的只读记录。</small></div><em>只读</em></section>
            <section class="mss-lottery-history-detail-summary">
              <header><div><b>${esc(activity.title)}</b><small>${esc(activity.id)}</small></div><em>已归档</em></header>
              <dl><div><dt>活动周期</dt><dd>${esc(activity.period)}</dd></div><div><dt>归档时间</dt><dd>${esc(activity.endedAt)}</dd></div></dl>
              <div class="mss-lottery-history-detail-stats"><span>参与<b>${activity.participants}</b>人</span><span>中奖<b>${activity.winners}</b>人</span><span>已领取<b>${activity.claimed}</b>人</span><span>未领取<b>${unclaimed}</b>人</span></div>
            </section>
            <nav class="mss-lottery-roster-tabs mss-lottery-history-detail-tabs" aria-label="历史活动名单类型"><button type="button" class="is-active" data-lottery-history-detail-roster="winners" aria-selected="true">已抽奖人列表 <small>${activity.winners}</small></button><button type="button" data-lottery-history-detail-roster="undrawn" aria-selected="false">未抽奖人列表 <small>${undrawn}</small></button></nav>
            <div class="mss-fq-search-row mss-lottery-history-detail-search"><label>${icon('search')}<input type="search" data-lottery-history-detail-search placeholder="搜索历史会员、编号或奖品" aria-label="搜索历史活动记录"></label></div>
            <nav class="mss-fq-status mss-lottery-history-claim-status" data-lottery-history-claim-status-nav aria-label="历史领取状态"><button type="button" class="is-active" data-lottery-history-claim-status="">全部</button><button type="button" data-lottery-history-claim-status="claimed">已领取</button><button type="button" data-lottery-history-claim-status="unclaimed">未领取</button></nav>
            <div class="mss-fq-result-count"><b data-lottery-history-detail-count role="status" aria-live="polite"></b><span>当前原型展示部分历史档案</span></div>
            <section class="mss-fq-results mss-lottery-history-record-list" data-lottery-history-detail-list></section>
          </main>
        </section>`);
      const historicalRecordHTML = record => {
        const isWinner = roster === 'winners';
        const stateLabel = isWinner ? (record.claimed ? '已领取' : '未领取 · 已截止') : '未抽奖';
        const historyIdLabel = isWinner ? '申请编号' : '名单编号';
        const recordType = isWinner ? '中奖礼品历史记录' : '未抽奖会员历史记录';
        const productTitle = isWinner ? `${record.tier} · ${record.prize}` : '未抽奖会员';
        const productSubtitle = isWinner ? `抽奖编号 ${record.lotteryId} · ${record.store}` : '活动结束时未参与抽奖';
        const decisionRows = isWinner
          ? [['中奖时间', record.recordedAt], ['领取结果', record.claimed ? `${record.store}已领取` : '活动结束前未领取']]
          : [['参与时间', record.recordedAt], ['归档状态', '活动结束时未抽奖']];
        const storeRows = isWinner
          ? [`会员门店：${record.store}`, `领奖门店：${record.claimed ? record.store : '未领取'}`]
          : [`会员门店：${record.store}`, `参与门店：${record.store}`];
        return `<article class="mss-freegift-card mss-activity-card mss-lottery-history-audit-card${isWinner && record.claimed ? ' is-reviewed is-approved' : ''}">
          <div class="mss-freegift-card-main">
            <header class="mss-freegift-card-head"><em class="mss-freegift-state">${esc(stateLabel)}</em><small>${esc(recordType)}</small><span class="mss-lottery-history-card-readonly">历史记录 · 只读</span></header>
            <p class="mss-audit-application-id">${historyIdLabel}：<b>${esc(record.id)}</b></p>
            <div class="mss-freegift-product mss-activity-product"><span>${icon(isWinner ? 'party-popper' : 'user-round')}</span><div><b>${esc(productTitle)}</b><small>${esc(productSubtitle)}</small></div></div>
            <div class="mss-freegift-member"><span class="mss-freegift-avatar">${esc(record.avatar)}</span><div><span class="mss-freegift-member-name"><b>${esc(record.actor)}</b>${activityMemberLevel(record,true)}</span><small>${esc(record.phone)}</small></div></div>
            <div class="mss-freegift-member-tags" aria-label="会员类型与等级">${activityMemberTagChips({ ...record, tags: [record.memberType] })}</div>
            <p class="mss-freegift-member-store">${storeRows.map(item => `<span>${esc(item)}</span>`).join('')}</p>
            <dl class="mss-activity-decision" aria-label="历史关键记录">${rowsHTML(decisionRows)}</dl>
            <dl class="mss-freegift-audit-meta mss-lottery-history-archive-meta" aria-label="历史归档信息"><div><dt>归档时间</dt><dd><time>${esc(activity.endedAt)}</time></dd></div></dl>
          </div>
        </article>`;
      };
      const renderRecords = () => {
        const term = normalized(search);
        const records = preview[roster].filter(record => {
          if (roster === 'winners' && claimStatus && (record.claimed ? 'claimed' : 'unclaimed') !== claimStatus) return false;
          return !term || normalized([record.id, record.actor, record.phone, record.level, record.memberType, record.store, record.tier, record.prize, record.lotteryId].join(' ')).includes(term);
        });
        const total = roster === 'winners' ? activity.winners : undrawn;
        frame.querySelector('[data-lottery-history-detail-count]').textContent = `${roster === 'winners' ? '历史中奖记录' : '历史未抽奖记录'} · ${total} 条`;
        frame.querySelector('[data-lottery-history-detail-list]').innerHTML = records.length ? records.map(historicalRecordHTML).join('') : `<div class="mss-fq-empty"><b>当前条件下暂无历史记录</b><p>可调整领取状态或清空搜索关键词后重试。</p></div>`;
        refreshIcons();
      };
      const returnToHistory = () => {
        showFrame(historyFrame);
        trigger?.focus({ preventScroll: true });
      };
      frame.querySelector('[data-lottery-history-detail-back]').addEventListener('click', returnToHistory);
      frame.querySelector('[data-lottery-history-detail-search]').addEventListener('input', event => { search = event.currentTarget.value; renderRecords(); });
      frame.querySelectorAll('[data-lottery-history-detail-roster]').forEach(button => button.addEventListener('click', () => {
        roster = button.dataset.lotteryHistoryDetailRoster;
        claimStatus = '';
        frame.querySelectorAll('[data-lottery-history-detail-roster]').forEach(item => { item.classList.toggle('is-active', item === button); item.setAttribute('aria-selected', String(item === button)); });
        frame.querySelector('[data-lottery-history-claim-status-nav]').hidden = roster !== 'winners';
        frame.querySelectorAll('[data-lottery-history-claim-status]').forEach(item => item.classList.toggle('is-active', !item.dataset.lotteryHistoryClaimStatus));
        renderRecords();
      }));
      frame.querySelectorAll('[data-lottery-history-claim-status]').forEach(button => button.addEventListener('click', () => {
        claimStatus = button.dataset.lotteryHistoryClaimStatus;
        frame.querySelectorAll('[data-lottery-history-claim-status]').forEach(item => item.classList.toggle('is-active', item === button));
        renderRecords();
      }));
      frame.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); returnToHistory(); } });
      renderRecords();
      showFrame(frame);
      frame.querySelector('[data-lottery-history-detail-back]').focus({ preventScroll: true });
    }

    function openQueryPage(config, modeKey = 'advanced', openFiltersInitially = false) {
      const menu = professionalMenus[config.key];
      const tile = menu.tiles.find(([key]) => key === modeKey);
      if (modeKey !== 'advanced' && !tile) modeKey = menu.tiles[0][0];
      const title = modeKey === 'advanced' ? '高级组合查询' : menu.tiles.find(([key]) => key === modeKey)[1];
      const hint = modeKey === 'advanced' ? menu.advancedText : `${menu.tiles.find(([key]) => key === modeKey)[3]}，可继续叠加其他条件。`;
      const primaryGroups = queryGroups(config, modeKey);
      const allGroups = [...queryGroups(config, 'advanced')];
      if(config.key==='birthday'){
        allGroups.sort((a,b)=>Number(b.key==='level')-Number(a.key==='level'));
        allGroups.unshift({key:'orderYear',title:'申请年份',source:'orderYear'});
      }
      primaryGroups.forEach(group => { if (!allGroups.some(item => item.key === group.key)) allGroups.unshift(group); });
      const pageGroups = visibleQueryGroups(config, modeKey, primaryGroups, allGroups);
      const birthdayMonthPopup = config.key === 'birthday' && modeKey === 'birthdayMonth';
      const queryState = queryStateFor(config, modeKey);
      const frame = runtimeFrame('audit', `runtime-${config.key}-query-${modeKey}`, `<section class="mss-phone mss-fq-phone mss-activity-query-phone" aria-label="${esc(title)}"><header class="mss-fq-header mss-fq-query-header"><button type="button" class="mss-fq-icon-button mss-fq-query-back" data-aq-query-back aria-label="返回${esc(config.title)}">${icon('chevron-left')}<span>返回</span></button><div><small>${esc(config.title)} · 专业查询</small><h2>${esc(title)}</h2></div><button type="button" class="mss-fq-icon-button" data-aq-query-nav aria-label="打开专业查询导航" aria-haspopup="dialog" aria-expanded="false">${icon('menu')}</button></header><main class="mss-fq-body"><div class="mss-fq-intro"><span>${esc(hint)}</span><em>原型示例数据</em></div><div class="mss-fq-search-row"><label>${icon('search')}<input type="search" data-aq-query-search value="${esc(queryState.keyword)}" placeholder="${esc(config.searchPlaceholder)}" aria-label="${esc(config.searchPlaceholder)}"></label><button type="button" class="mss-fq-filter-button" data-aq-query-filter aria-haspopup="dialog" aria-expanded="false">${icon('sliders-horizontal')}${birthdayMonthPopup ? '选择月份' : '筛选'} <b data-aq-filter-count>0</b></button></div><section class="mss-fq-primary" data-aq-primary${pageGroups.length ? '' : ' hidden'}></section><div class="mss-fq-criteria" data-aq-criteria></div><nav class="mss-fq-status" aria-label="申请审核状态">${[['', '全部'], ['pending', '待审核'], ['approved', '已通过'], ['rejected', '未通过']].map(([value, label]) => `<button type="button" data-aq-status="${value}">${label}</button>`).join('')}</nav>${modeKey === 'advanced' ? `<dl class="mss-freegift-totals mss-fq-totals${config.refundLabel ? ' is-four' : config.revenueLabel ? ' is-three' : ''}" data-aq-totals aria-label="当前高级查询结果统计"><div><dt>${esc(config.metricLabel)}</dt><dd><b data-aq-completed>0</b><span>${esc(config.metricUnit)}</span></dd></div><div><dt>${esc(config.totalLabel)}</dt><dd><b data-aq-total>0</b><span>${esc(config.totalUnit)}</span></dd></div>${config.revenueLabel ? `<div><dt>${esc(config.revenueLabel)}</dt><dd><b data-aq-revenue>0.00</b><span>${esc(config.revenueUnit)}</span></dd></div>` : ''}${config.refundLabel ? `<div><dt>${esc(config.refundLabel)}</dt><dd><b data-aq-refund-total>0.00</b><span>${esc(config.refundUnit)}</span></dd></div>` : ''}</dl>` : ''}<div class="mss-fq-result-count"><b data-aq-result-count role="status" aria-live="polite"></b><span>条件之间取交集</span></div><section class="mss-fq-results mss-activity-query-results" data-aq-results></section></main></section>`);
      const update = () => {
        const records = stateFor(config).records;
        const results = filterQueryRecords(records, queryState, allGroups);
        frame.querySelectorAll('[data-call-recording]').forEach(audio => audio.pause());
        frame.querySelector('[data-aq-primary]').innerHTML = pageGroups.map((group, index) => queryGroupHTML(config, queryState, allGroups, group, index > 0)).join('');
        frame.querySelector('[data-aq-criteria]').innerHTML = queryCriteriaHTML(allGroups, queryState);
        frame.querySelectorAll('[data-aq-status]').forEach(button => { const active = button.dataset.aqStatus === queryState.status; button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active)); });
        frame.querySelector('[data-aq-result-count]').textContent = `查询结果 · ${results.length} 条申请`;
        frame.querySelector('[data-aq-results]').innerHTML = results.length ? results.map(record => queryCardHTML(config, record, modeKey)).join('') : `<div class="mss-fq-empty"><b>当前条件下暂无申请</b><p>可取消部分条件或清空关键词后重试。</p><button type="button" data-aq-clear-query>清除查询条件</button></div>`;
        const selectedCount = Object.values(queryState.selections).reduce((sum, values) => sum + values.length, 0);
        frame.querySelector('[data-aq-filter-count]').textContent = String(selectedCount);
        if (modeKey === 'advanced') {
          frame.querySelector('[data-aq-completed]').textContent = String(results.filter(record => record.metricDone).length);
          frame.querySelector('[data-aq-total]').textContent = String(results.length);
          const revenue = frame.querySelector('[data-aq-revenue]');
          if (revenue) revenue.textContent = formatRevenue(transactionRevenue(results));
          const refunds = frame.querySelector('[data-aq-refund-total]');
          if (refunds) refunds.textContent = formatRevenue(refundRevenue(results));
        }
        refreshIcons();
        bindActivityCallRecordings(frame);
      };
      const toggleChoice = button => {
        const key = button.dataset.aqGroup, value = button.dataset.aqValue;
        queryState.selections[key] = nextQuerySelection(key, queryState.selections[key] || [], value);
        update();
      };
      const returnToAudit = () => {
        const audit = root.querySelector(`[data-flow-kind="${config.kind}"]`);
        if (audit) showFrame(audit); else open(config.title);
        root.querySelector(`[data-flow-kind="${config.kind}"] [data-activity-pro-open]`)?.focus({ preventScroll: true });
      };
      frame.querySelector('[data-aq-query-back]').addEventListener('click', returnToAudit);
      frame.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        returnToAudit();
      });
      frame.querySelector('[data-aq-query-nav]').addEventListener('click', event => openProfessionalNavigation(config, frame, event.currentTarget));
      frame.querySelector('[data-aq-query-filter]').addEventListener('click', event => openQueryFilterPanel(config, frame, event.currentTarget, queryState, allGroups, update));
      frame.querySelector('[data-aq-query-search]').addEventListener('input', event => { queryState.keyword = event.currentTarget.value; update(); });
      frame.querySelectorAll('[data-aq-status]').forEach(button => button.addEventListener('click', () => { queryState.status = button.dataset.aqStatus; update(); }));
      frame.querySelector('[data-aq-primary]').addEventListener('click', event => { const button = event.target.closest('[data-aq-choice]'); if (button) toggleChoice(button); });
      frame.querySelector('[data-aq-criteria]').addEventListener('click', event => {
        const button = event.target.closest('[data-aq-remove]');
        if (!button) return;
        queryState.selections[button.dataset.aqGroup] = (queryState.selections[button.dataset.aqGroup] || []).filter(value => value !== button.dataset.aqValue);
        update();
      });
      frame.querySelector('[data-aq-results]').addEventListener('click', event => {
        if (!event.target.closest('[data-aq-clear-query]')) return;
        queryState.keyword = '';
        queryState.status = '';
        queryState.selections = {};
        frame.querySelector('[data-aq-query-search]').value = '';
        update();
      });
      update();
      showFrame(frame);
      frame.querySelector('[data-aq-query-back]').focus({ preventScroll: true });
      if (openFiltersInitially) openQueryFilterPanel(config, frame, frame.querySelector('[data-aq-query-filter]'), queryState, allGroups, update);
    }

    function openSummaryResultsPage(config, mode = 'all', trigger = null) {
      if (config.key !== 'presale' || !['approved', 'all'].includes(mode)) return false;
      const approvedOnly = mode === 'approved';
      const title = approvedOnly ? config.metricLabel : config.totalLabel;
      const hint = approvedOnly
        ? '此页独立显示审核状态为“已通过”的预售订单。'
        : '此页独立显示本次预售审核周期内的全部申请。';
      const frame = runtimeFrame('audit', `runtime-presale-summary-${mode}`, `<section class="mss-phone mss-fq-phone mss-activity-query-phone mss-presale-summary-phone" aria-label="${esc(title)}"><header class="mss-fq-header mss-fq-query-header"><button type="button" class="mss-fq-icon-button mss-fq-query-back" data-presale-summary-back aria-label="返回预售审核">${icon('chevron-left')}<span>返回</span></button><div><small>预售审核 · 统计查询</small><h2>${esc(title)}</h2></div><span class="mss-fq-header-spacer" aria-hidden="true"></span></header><main class="mss-fq-body"><div class="mss-fq-intro mss-presale-summary-intro"><span>${esc(hint)}</span><em data-presale-summary-count></em></div><div class="mss-fq-search-row mss-presale-summary-search"><label>${icon('search')}<input type="search" data-presale-summary-search placeholder="${esc(config.searchPlaceholder)}" aria-label="${esc(config.searchPlaceholder)}"></label></div><div class="mss-fq-result-count"><b data-presale-summary-result-count role="status" aria-live="polite"></b><span>${approvedOnly ? '查询条件：已通过' : '查询条件：全部申请'}</span></div><section class="mss-fq-results mss-activity-query-results" data-presale-summary-results></section></main></section>`);
      let keyword = '';
      const update = () => {
        const results = filterSummaryQueryRecords(stateFor(config).records, mode, keyword);
        frame.querySelectorAll('[data-call-recording]').forEach(audio => audio.pause());
        frame.querySelector('[data-presale-summary-count]').textContent = `${results.length} 单`;
        frame.querySelector('[data-presale-summary-result-count]').textContent = `查询结果 · ${results.length} 条预售订单`;
        frame.querySelector('[data-presale-summary-results]').innerHTML = results.length
          ? results.map(record => queryCardHTML(config, record, approvedOnly ? 'summaryApproved' : 'summaryAll')).join('')
          : '<div class="mss-fq-empty"><b>暂无符合条件的预售订单</b><p>可清空搜索关键词后重试。</p><button type="button" data-presale-summary-clear>清空搜索</button></div>';
        refreshIcons();
        bindActivityCallRecordings(frame);
      };
      const returnToAudit = () => {
        const audit = root.querySelector(`[data-flow-kind="${config.kind}"]`);
        if (audit) showFrame(audit); else open(config.title);
        trigger?.focus({ preventScroll: true });
      };
      frame.querySelector('[data-presale-summary-back]').addEventListener('click', returnToAudit);
      frame.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        event.preventDefault();
        returnToAudit();
      });
      frame.querySelector('[data-presale-summary-search]').addEventListener('input', event => {
        keyword = event.currentTarget.value;
        update();
      });
      frame.querySelector('[data-presale-summary-results]').addEventListener('click', event => {
        if (!event.target.closest('[data-presale-summary-clear]')) return;
        keyword = '';
        frame.querySelector('[data-presale-summary-search]').value = '';
        update();
      });
      update();
      showFrame(frame);
      frame.querySelector('[data-presale-summary-back]').focus({ preventScroll: true });
      return true;
    }

    function open(label) {
      const config = configs[label];
      if (!config) return false;
      const state = stateFor(config);
      const frame = runtimeFrame('audit', config.kind, shell(config, state));
      const phone = frame.querySelector('.mss-activity-audit-phone');
      const list = frame.querySelector('[data-activity-list]');
      const empty = frame.querySelector('[data-activity-empty]');
      const overlay = frame.querySelector('[data-activity-overlay]');
      const filterDrawer = frame.querySelector('.mss-activity-filter-drawer');
      const actionDrawer = frame.querySelector('.mss-activity-action-drawer');
      const reviewLayer = frame.querySelector('[data-activity-review-layer]');
      let activeDrawer = null;
      let drawerTrigger = null;
      let reviewRecordId = '';
      let reviewMode = 'approved';
      let reviewTrigger = null;
      let reviewBackground = [];
      const acknowledgedMemberAlerts = new Set();

      const selectedFilterCount = () => Object.values(state.filters).reduce((sum, values) => sum + values.length, 0);
      const syncNavigationControls = () => {
        frame.querySelectorAll('[data-activity-status]').forEach(button => button.classList.toggle('is-active', button.dataset.activityStatus === state.status));
        frame.querySelectorAll('[data-activity-period]').forEach(button => button.classList.toggle('is-active', button.dataset.activityPeriod === state.period));
      };
      const syncFilterControls = () => {
        frame.querySelectorAll('[data-activity-filter-group]').forEach(group => {
          const selected = state.filters[group.dataset.activityFilterGroup] || [];
          group.querySelectorAll('[data-activity-filter-value]').forEach(button => {
            const value = button.dataset.activityFilterValue;
            const active = value ? selected.includes(value) : !selected.length;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', String(active));
          });
        });
        const count = selectedFilterCount();
        frame.querySelectorAll('[data-activity-filter-count]').forEach(node => { node.textContent = String(count); node.hidden = !count; });
      };
      const render = () => {
        const isUndrawn = config.key === 'lottery' && state.roster === 'undrawn';
        const visible = isUndrawn ? filterLotteryUndrawnRecords(state.undrawnRecords, state.search) : filterRecords(state.records, state);
        frame.querySelectorAll('[data-call-recording]').forEach(audio => audio.pause());
        list.innerHTML = visible.map(record => isUndrawn ? lotteryUndrawnCardHTML(record) : cardHTML(config, record)).join('');
        list.hidden = !visible.length;
        empty.hidden = Boolean(visible.length);
        frame.querySelectorAll('[data-lottery-winner-only]').forEach(element => { element.hidden = isUndrawn; });
        frame.querySelector('[data-activity-summary-title]').textContent = isUndrawn ? '本次活动待抽奖会员' : config.summaryTitle;
        frame.querySelector('[data-activity-summary-text]').textContent = isUndrawn ? '联系参与会员并查看本次活动呼叫记录' : config.summaryText;
        frame.querySelector('[data-activity-list-title]').textContent = isUndrawn ? '未抽奖会员' : config.listTitle;
        frame.querySelector('[data-activity-result-count]').textContent = `共 ${visible.length} 条`;
        frame.querySelector('[data-activity-search]').placeholder = isUndrawn ? '搜索未抽奖会员、手机号或会员等级' : config.searchPlaceholder;
        frame.querySelector('[data-activity-empty-title]').textContent = isUndrawn ? '暂无符合条件的未抽奖会员' : config.emptyTitle;
        frame.querySelector('[data-activity-empty-text]').textContent = isUndrawn ? '可清空搜索关键词后重试。' : config.emptyText;
        frame.querySelector('[data-activity-pending-count]').textContent = isUndrawn ? `${state.undrawnRecords.length} 人未抽奖` : `${state.records.filter(record => record.status === 'pending').length} 项待处理`;
        frame.querySelector('[data-activity-completed]').textContent = String(state.records.filter(record => record.metricDone).length);
        frame.querySelector('[data-activity-total]').textContent = String(state.records.length);
        const revenue = frame.querySelector('[data-activity-revenue]');
        if (revenue) revenue.textContent = formatRevenue(transactionRevenue(visible));
        const refunds = frame.querySelector('[data-activity-refund-total]');
        if (refunds) refunds.textContent = formatRevenue(refundRevenue(visible));
        syncNavigationControls();
        syncFilterControls();
        refreshIcons();
        bindActivityCallRecordings(frame);
      };
      const profileChoiceFieldHTML = (name, label, values, selected) => {
        const choices = [...new Set([...values, selected].filter(Boolean))];
        return `<div class="mss-freegift-review-field mss-profile-choice-field"><span><i class="mss-freegift-review-required">*</i>${esc(label)}</span><div class="mss-profile-choice" data-profile-choice><input type="hidden" name="${esc(name)}" value="${esc(selected)}"><button type="button" class="mss-profile-choice-trigger" data-profile-choice-trigger aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}：${esc(selected)}"><span data-profile-choice-current>${esc(selected)}</span>${icon('chevron-down')}</button><div class="mss-profile-choice-menu" data-profile-choice-menu role="listbox" aria-label="选择${esc(label)}" hidden>${choices.map(value => `<button type="button" data-profile-choice-option data-value="${esc(value)}" role="option" aria-selected="${String(value === selected)}" class="${value === selected ? 'is-selected' : ''}"><span>${esc(value)}</span><i aria-hidden="true">✓</i></button>`).join('')}</div></div></div>`;
      };
      const profileStatusFieldHTML = profile => {
        const phoneStatus = PHONE_STATUSES.includes(profile.phoneStatus) ? profile.phoneStatus : '正常';
        const locality = profile.locality || (profile.isNonLocal === true ? '外地会员' : '本地会员');
        const options = (name, values, selected) => values.map(value => `<label><input type="radio" name="${esc(name)}" value="${esc(value)}"${value === selected ? ' checked' : ''}><span>${esc(value)}</span></label>`).join('');
        return `<section class="mss-profile-status-editor" aria-labelledby="activity-member-status-title"><div class="mss-profile-status-title"><b id="activity-member-status-title">会员状态</b><small>审核人员可根据核实结果手动修改</small></div><div class="mss-profile-status-group"><span>号码状态</span><div class="mss-profile-status-options is-phone" role="radiogroup" aria-label="号码状态">${options('phoneStatus', PHONE_STATUSES, phoneStatus)}</div></div><div class="mss-profile-status-group"><span>会员归属</span><div class="mss-profile-status-options is-locality" role="radiogroup" aria-label="会员归属">${options('locality', MEMBER_LOCALITIES, locality)}</div></div></section>`;
      };
      const bindProfileChoices = form => {
        const choices = [...form.querySelectorAll('[data-profile-choice]')];
        const closeAll = except => choices.forEach(choice => {
          if (choice === except) return;
          choice.querySelector('[data-profile-choice-menu]').hidden = true;
          choice.querySelector('[data-profile-choice-trigger]').setAttribute('aria-expanded', 'false');
        });
        const sync = () => choices.forEach(choice => {
          const input = choice.querySelector('input[type="hidden"]');
          const trigger = choice.querySelector('[data-profile-choice-trigger]');
          choice.querySelector('[data-profile-choice-current]').textContent = input.value;
          trigger.setAttribute('aria-label', `${choice.parentElement.firstElementChild.textContent.replace('*', '').trim()}：${input.value}`);
          choice.querySelectorAll('[data-profile-choice-option]').forEach(option => {
            const selected = option.dataset.value === input.value;
            option.classList.toggle('is-selected', selected);
            option.setAttribute('aria-selected', String(selected));
          });
        });
        choices.forEach(choice => {
          const input = choice.querySelector('input[type="hidden"]');
          const trigger = choice.querySelector('[data-profile-choice-trigger]');
          const menu = choice.querySelector('[data-profile-choice-menu]');
          trigger.addEventListener('click', () => {
            const opening = menu.hidden;
            closeAll(choice);
            menu.hidden = !opening;
            trigger.setAttribute('aria-expanded', String(opening));
            if (opening) menu.querySelector('.is-selected, [data-profile-choice-option]')?.focus({ preventScroll: true });
          });
          menu.querySelectorAll('[data-profile-choice-option]').forEach(option => option.addEventListener('click', () => {
            input.value = option.dataset.value;
            sync();
            menu.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
            trigger.focus({ preventScroll: true });
          }));
          menu.addEventListener('keydown', event => {
            const options = [...menu.querySelectorAll('[data-profile-choice-option]')];
            const index = options.indexOf(document.activeElement);
            if (event.key === 'Escape') { event.preventDefault(); menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); trigger.focus({ preventScroll: true }); }
            else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); options[(index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]?.focus({ preventScroll: true }); }
          });
        });
        form.addEventListener('click', event => { if (!event.target.closest('[data-profile-choice]')) closeAll(); });
        sync();
        return { sync, closeAll };
      };
      const profileRegionFieldHTML = (region = '', address = '') => `<div class="mss-freegift-review-field mss-profile-region-field"><span>所在地区</span><div class="mss-profile-region" data-profile-region><input type="hidden" name="region" value="${esc(region)}"><button type="button" class="mss-profile-choice-trigger mss-profile-region-trigger" data-profile-region-trigger aria-haspopup="listbox" aria-expanded="false"><span class="${region ? '' : 'is-placeholder'}" data-profile-region-current>${esc(region || '省 / 市 / 区县')}</span>${icon('chevron-down')}</button><div class="mss-profile-region-menu" data-profile-region-menu hidden><div class="mss-profile-region-steps" aria-label="地区层级"><button type="button" class="is-current" data-profile-region-step="province">省份</button><button type="button" data-profile-region-step="city" disabled>城市</button><button type="button" data-profile-region-step="district" disabled>区县</button></div><div class="mss-profile-region-options" data-profile-region-options role="listbox" aria-label="选择省份"></div><p class="mss-profile-region-hint" data-profile-region-hint>请选择省份</p></div></div></div><label class="mss-freegift-review-field"><span>详细地址</span><input name="address" value="${esc(address)}" maxlength="80" placeholder="街道、门牌号等"></label>`;
      const bindProfileRegion = form => {
        const root = form.querySelector('[data-profile-region]');
        if (!root) return { sync() {}, close() {} };
        const input = root.querySelector('input[name="region"]');
        const trigger = root.querySelector('[data-profile-region-trigger]');
        const current = root.querySelector('[data-profile-region-current]');
        const menu = root.querySelector('[data-profile-region-menu]');
        const options = root.querySelector('[data-profile-region-options]');
        const hint = root.querySelector('[data-profile-region-hint]');
        const steps = [...root.querySelectorAll('[data-profile-region-step]')];
        const data = Array.isArray(window.MerchantRegionData) ? window.MerchantRegionData : [];
        const genericCities = new Set(['市辖区', '县', '省直辖县级行政区划', '自治区直辖县级行政区划']);
        const empty = () => ({ province: '', city: '', district: '' });
        const provinceFor = code => data.find(item => item.code === code);
        const cityFor = (province, code) => provinceFor(province)?.children?.find(item => item.code === code);
        const nodesFor = selection => { const province = provinceFor(selection.province); const city = cityFor(selection.province, selection.city); return { province, city, district: city?.children?.find(item => item.code === selection.district) }; };
        const format = selection => { const { province, city, district } = nodesFor(selection); return [province?.name, city && !genericCities.has(city.name) ? city.name : '', district?.name].filter(Boolean).join(' / '); };
        const matchSaved = value => {
          const normalized = String(value || '').replace(/\s*\/\s*/g, '/').replace(/\s+/g, '');
          if (!normalized) return null;
          for (const province of data) for (const city of province.children || []) for (const district of city.children || []) {
            const names = [`${province.name}/${city.name}/${district.name}`, `${province.name}${city.name}${district.name}`];
            if (genericCities.has(city.name)) names.push(`${province.name}/${district.name}`, `${province.name}${district.name}`);
            if (names.some(name => name.replace(/\s+/g, '') === normalized)) return { province: province.code, city: city.code, district: district.code };
          }
          return null;
        };
        let selection = matchSaved(input.value) || empty();
        let step = selection.city ? 'district' : selection.province ? 'city' : 'province';
        const stepLabel = key => ({ province: '省份', city: '城市', district: '区县' })[key];
        const itemsForStep = () => step === 'province' ? data : step === 'city' ? provinceFor(selection.province)?.children || [] : cityFor(selection.province, selection.city)?.children || [];
        const closeRegion = () => { menu.hidden = true; trigger.setAttribute('aria-expanded', 'false'); };
        const renderCurrent = () => { current.textContent = input.value || '省 / 市 / 区县'; current.classList.toggle('is-placeholder', !input.value); trigger.setAttribute('aria-label', `所在地区：${input.value || '未填写'}`); };
        const commit = () => { input.value = format(selection); renderCurrent(); closeRegion(); trigger.focus({ preventScroll: true }); };
        const renderRegion = () => {
          const nodes = nodesFor(selection);
          const values = { province: nodes.province?.name, city: nodes.city && genericCities.has(nodes.city.name) ? '直辖市' : nodes.city?.name, district: nodes.district?.name };
          steps.forEach(button => { const key = button.dataset.profileRegionStep; button.textContent = values[key] || stepLabel(key); button.disabled = key === 'city' ? !nodes.province : key === 'district' ? !nodes.city : false; button.classList.toggle('is-current', step === key); });
          const selectedCode = selection[step], items = itemsForStep();
          options.setAttribute('aria-label', `选择${stepLabel(step)}`);
          options.innerHTML = items.length ? items.map(item => `<button type="button" data-profile-region-code="${esc(item.code)}" role="option" aria-selected="${String(item.code === selectedCode)}" class="${item.code === selectedCode ? 'is-selected' : ''}"><span>${esc(item.name)}</span><i aria-hidden="true">✓</i></button>`).join('') : '<span class="mss-profile-region-empty">暂无地区数据</span>';
          hint.textContent = step === 'province' ? '请选择省份' : step === 'city' ? `已选 ${nodes.province?.name || ''}，请选择城市` : `已选 ${[nodes.province?.name, nodes.city && !genericCities.has(nodes.city.name) ? nodes.city.name : ''].filter(Boolean).join(' / ')}，请选择区县`;
        };
        const sync = () => { selection = matchSaved(input.value) || empty(); step = selection.city ? 'district' : selection.province ? 'city' : 'province'; renderCurrent(); };
        trigger.addEventListener('click', () => { const opening = menu.hidden; if (!opening) { closeRegion(); return; } sync(); menu.hidden = false; trigger.setAttribute('aria-expanded', 'true'); renderRegion(); options.querySelector('.is-selected, [data-profile-region-code]')?.focus({ preventScroll: true }); });
        steps.forEach(button => button.addEventListener('click', () => { if (!button.disabled) { step = button.dataset.profileRegionStep; renderRegion(); } }));
        options.addEventListener('click', event => {
          const option = event.target.closest?.('[data-profile-region-code]');
          if (!option) return;
          event.stopPropagation();
          const selected = itemsForStep().find(item => item.code === option.dataset.profileRegionCode);
          if (!selected) return;
          if (step === 'province') { selection = { province: selected.code, city: '', district: '' }; const cities = selected.children || []; if (cities.length === 1 && genericCities.has(cities[0].name)) { selection.city = cities[0].code; step = cities[0].children?.length ? 'district' : 'city'; } else step = 'city'; }
          else if (step === 'city') { selection.city = selected.code; selection.district = ''; if (selected.children?.length) step = 'district'; else commit(); }
          else { selection.district = selected.code; commit(); }
          if (!menu.hidden) renderRegion();
        });
        menu.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); closeRegion(); trigger.focus({ preventScroll: true }); } });
        form.addEventListener('click', event => { if (!event.target.closest('[data-profile-region]')) closeRegion(); });
        sync();
        return { sync, close: closeRegion };
      };
      const openMemberProfileEditor = (record, trigger) => {
        const profile = record.memberProfile || record;
        const memberType = profile.memberType || (profile.tags || []).find(tag => MEMBER_TYPES.includes(tag)) || '小程序会员';
        const memberStore = profile.memberStore || afterColon((record.storeLine || []).find(item => /会员门店|登记门店/.test(item))) || '中心店';
        const phoneStatus = PHONE_STATUSES.includes(profile.phoneStatus) ? profile.phoneStatus : '正常';
        const locality = profile.locality || (profile.isNonLocal === true ? '外地会员' : '本地会员');
        const content = `<section class="mss-freegift-drawer-group mss-activity-profile-view" data-activity-profile-view><dl class="mss-freegift-audit-meta mss-freegift-fold-meta">${rowsHTML([['会员姓名', profile.actor], ['手机号', profile.phone || '未登记'], ['详细单位', profile.unit || '未填写'], ['号码状态', phoneStatus], ['会员归属', locality], ['会员类型', memberType], ['会员等级', profile.level || '未登记'], ['会员门店', memberStore], ['所在地区', profile.region || '未填写'], ['详细地址', profile.address || '未填写']])}</dl></section><form class="mss-activity-profile-form" data-activity-profile-form hidden novalidate><label class="mss-freegift-review-field"><span><i class="mss-freegift-review-required">*</i>会员姓名</span><input name="actor" value="${esc(profile.actor)}" maxlength="20" required></label><label class="mss-freegift-review-field"><span><i class="mss-freegift-review-required">*</i>手机号</span><input name="phone" type="tel" value="${esc(profile.phone || '')}" maxlength="20" required></label><label class="mss-freegift-review-field"><span>详细单位</span><input name="unit" value="${esc(profile.unit || '')}" maxlength="80" placeholder="公司、门店或所在单位"></label>${profileChoiceFieldHTML('memberStore', '会员门店', MEMBER_STORES, memberStore)}${profileRegionFieldHTML(profile.region || '', profile.address || '')}<p class="mss-activity-profile-error" data-activity-profile-error hidden>请完整填写会员资料</p></form>`;
        const footer = '<button type="button" class="is-primary" data-activity-profile-edit>修改资料</button><button type="button" data-activity-profile-cancel hidden>取消修改</button><button type="button" class="is-primary" data-activity-profile-save hidden>保存资料</button>';
        const { layer, close } = showProfessionalPanel(frame, trigger, '会员资料', `${profile.actor} · ${config.requestName}`, content, footer);
        layer.classList.add('mss-activity-profile-layer');
        const view = layer.querySelector('[data-activity-profile-view]');
        const form = layer.querySelector('[data-activity-profile-form]');
        const profileChoices = bindProfileChoices(form);
        const profileRegion = bindProfileRegion(form);
        const editButton = layer.querySelector('[data-activity-profile-edit]');
        const cancelButton = layer.querySelector('[data-activity-profile-cancel]');
        const saveButton = layer.querySelector('[data-activity-profile-save]');
        const error = layer.querySelector('[data-activity-profile-error]');
        const setEditing = editing => {
          if (!editing) { form.reset(); profileChoices.sync(); profileChoices.closeAll(); profileRegion.sync(); profileRegion.close(); }
          view.hidden = editing;
          form.hidden = !editing;
          editButton.hidden = editing;
          cancelButton.hidden = !editing;
          saveButton.hidden = !editing;
          error.hidden = true;
          (editing ? form.elements.actor : editButton).focus({ preventScroll: true });
        };
        editButton.addEventListener('click', () => setEditing(true));
        cancelButton.addEventListener('click', () => setEditing(false));
        saveButton.addEventListener('click', () => form.requestSubmit());
        form.addEventListener('submit', event => {
          event.preventDefault();
          const updates = Object.fromEntries([...form.elements].filter(field => field.name && (field.type !== 'radio' || field.checked)).map(field => [field.name, field.value]));
          if (!form.reportValidity() || !updateMemberProfile(record, updates)) {
            error.hidden = false;
            return;
          }
          close(false);
          render();
          showToast('会员资料已更新');
        });
        setEditing(true);
      };
      const openMemberStatusEditor = (record, trigger) => {
        const profile = memberForReview(record);
        if (!profile) return;
        const content = `<form class="mss-activity-profile-form" data-activity-status-form>${profileStatusFieldHTML(profile)}</form>`;
        const footer = '<button type="button" data-activity-status-cancel>取消</button><button type="button" class="is-primary" data-activity-status-save>保存状态</button>';
        const { layer, close } = showProfessionalPanel(frame, trigger, '会员状态转换', `${profile.actor || record.actor} · ${config.requestName}`, content, footer);
        const form = layer.querySelector('[data-activity-status-form]');
        layer.querySelector('[data-activity-status-cancel]').addEventListener('click', () => close());
        layer.querySelector('[data-activity-status-save]').addEventListener('click', () => form.requestSubmit());
        form.addEventListener('submit', event => {
          event.preventDefault();
          const phoneStatus = form.elements.phoneStatus?.value;
          const locality = form.elements.locality?.value;
          if (!PHONE_STATUSES.includes(phoneStatus) || !MEMBER_LOCALITIES.includes(locality)) return;
          globalThis.StoreOps?.logProfile(record,memberForReview(record),{phoneStatus,locality});
          updateMemberStatus(record, 'phoneStatus', phoneStatus);
          updateMemberStatus(record, 'locality', locality);
          close(false);
          render();
          showToast('会员状态已更新');
        });
        form.querySelector('input:checked')?.focus({ preventScroll: true });
      };
      const openMemberLevelEditor = (record, trigger) => {
        const profile = memberForReview(record);
        if (!profile) return;
        const selected = MEMBER_LEVELS.includes(profile.level) ? profile.level : '普通会员';
        const options = MEMBER_LEVELS.map(level => `<label class="${memberLevelTone(level)}"><input type="radio" name="level" value="${esc(level)}"${level === selected ? ' checked' : ''}><span><b>${esc(level)}</b><small>${esc(memberLevelMeaning(level))}</small></span></label>`).join('');
        const content = `<form class="mss-member-level-form" data-activity-level-form><p>点击选择新的会员等级，颜色用于快速识别会员类型。</p><div class="mss-member-level-options" role="radiogroup" aria-label="选择会员等级">${options}</div></form>`;
        const footer = '<button type="button" data-activity-level-cancel>取消</button><button type="button" class="is-primary" data-activity-level-save>确认修改</button>';
        const { layer, close } = showProfessionalPanel(frame, trigger, '修改会员等级', `${profile.actor || record.actor} · 当前${selected}`, content, footer);
        const form = layer.querySelector('[data-activity-level-form]');
        layer.querySelector('[data-activity-level-cancel]').addEventListener('click', () => close());
        layer.querySelector('[data-activity-level-save]').addEventListener('click', () => form.requestSubmit());
        form.addEventListener('submit', event => {
          event.preventDefault();
          const level = form.elements.level?.value;
          if (!updateMemberStatus(record, 'level', level)) return;
          close(false);
          render();
          globalThis.StoreOps?.logChange(record,'会员等级',selected,level);
          showToast(`会员等级已修改为${level}`);
          if(['普通会员','初级会员'].includes(selected)&&/^[一二三四五]级会员$/.test(level))openMemberProfileEditor(record,trigger);
        });
        form.querySelector('input:checked')?.focus({ preventScroll: true });
      };
      const closeDrawer = (restoreFocus = true) => {
        if (!activeDrawer) return;
        activeDrawer.classList.remove('is-open');
        activeDrawer.setAttribute('aria-hidden', 'true');
        activeDrawer.inert = true;
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        drawerTrigger?.setAttribute('aria-expanded', 'false');
        if (restoreFocus) drawerTrigger?.focus({ preventScroll: true });
        activeDrawer = null;
        drawerTrigger = null;
      };
      const openDrawer = (drawer, trigger) => {
        closeDrawer(false);
        activeDrawer = drawer;
        drawerTrigger = trigger;
        overlay.classList.add('is-open');
        overlay.setAttribute('aria-hidden', 'false');
        drawer.classList.add('is-open');
        drawer.setAttribute('aria-hidden', 'false');
        drawer.inert = false;
        trigger?.setAttribute('aria-expanded', 'true');
        drawer.querySelector('button')?.focus({ preventScroll: true });
      };
      const closeReview = (restoreFocus = true) => {
        if (reviewLayer.hidden) return;
        reviewLayer.hidden = true;
        reviewBackground.forEach(([child, inert]) => { child.inert = inert; });
        reviewBackground = [];
        if (restoreFocus) reviewTrigger?.focus({ preventScroll: true });
        reviewRecordId = '';
        reviewTrigger = null;
      };
      const openReview = (record, mode, trigger) => {
        if (!record || record.status !== 'pending') return;
        closeDrawer(false);
        reviewRecordId = record.id;
        reviewMode = mode;
        reviewTrigger = trigger;
        const rejected = mode === 'rejected';
        const reminder = mode === 'reminder';
        const reviewedMember = memberForReview(record);
        reviewLayer.querySelector('[data-activity-review-title]').textContent = reminder ? '会员异常提醒' : (rejected ? '确认未通过' : (config.approveDialogTitle || '确认通过审核'));
        reviewLayer.querySelector('[data-activity-review-subtitle]').textContent = `${reviewedMember.actor} · ${config.requestName}`;
        const note = reviewLayer.querySelector('[data-purchase-note]');
        if (note) {
          const text = !rejected && !reminder && record.paymentStatus !== 'refunded' && ['lottery','presale'].includes(config.key)
            ? globalThis.ActivityTools?.reminder(config.key, record.purchaseAmount, record.staffReferral) : '';
          note.textContent = text || '';
          note.hidden = !text;
        }
        const memberAlerts = reviewLayer.querySelector('[data-activity-member-alerts]');
        const { emptyNumber, notFollowed, zombieMember } = memberAlertFacts(record);
        const showZombieAlert = Boolean(config.supportsZombieAlerts && zombieMember);
        const showMemberAlerts = Boolean(config.supportsMemberAlerts && reminder && (emptyNumber || notFollowed || showZombieAlert));
        memberAlerts.hidden = !showMemberAlerts;
        if (showMemberAlerts) {
          const phoneAlert = memberAlerts.querySelector('[data-activity-phone-alert]');
          const followAlert = memberAlerts.querySelector('[data-activity-follow-alert]');
          const zombieAlert = memberAlerts.querySelector('[data-activity-zombie-alert]');
          phoneAlert.hidden = !emptyNumber;
          followAlert.hidden = !notFollowed;
          zombieAlert.hidden = !showZombieAlert;
          phoneAlert.classList.toggle('is-warning', emptyNumber);
          followAlert.classList.toggle('is-warning', notFollowed);
          zombieAlert.classList.toggle('is-warning', showZombieAlert);
          phoneAlert.querySelector('[data-activity-phone-alert-value]').textContent = reviewedMember.phoneStatus;
          followAlert.querySelector('[data-activity-follow-alert-value]').textContent = '未关注';
          zombieAlert.querySelector('[data-activity-zombie-alert-value]').textContent = reviewedMember.activity || '僵尸粉';
        }
        const field = reviewLayer.querySelector('[data-activity-reject-field]');
        const reason = reviewLayer.querySelector('[data-activity-reject-reason]');
        const error = reviewLayer.querySelector('[data-activity-reject-error]');
        reviewLayer.querySelector('[data-activity-review-checks]').hidden = reminder;
        field.hidden = !rejected;
        reason.required = rejected;
        reason.value = '';
        error.hidden = true;
        reviewLayer.querySelector('[data-activity-review-submit]').textContent = reminder ? '确认提醒' : (rejected ? '确认未通过' : (config.approveConfirmText || '确认通过'));
        reviewBackground = [...phone.children].filter(child => child !== reviewLayer).map(child => [child, child.inert]);
        reviewBackground.forEach(([child]) => { child.inert = true; });
        reviewLayer.hidden = false;
        refreshIcons();
        reviewLayer.querySelector('[data-activity-review-title]').focus({ preventScroll: true });
      };

      frame.querySelector('.mss-runtime-back').addEventListener('click', () => {
        showFrame('audit-main');
        [...root.querySelectorAll('[data-flow-kind="audit-main"] .mss-audit-hub-icons button')].find(button => button.querySelector('b')?.textContent.trim() === config.title)?.focus({ preventScroll: true });
      });
      frame.querySelector('[data-activity-pro-open]').addEventListener('click', event => openProfessionalNavigation(config, frame, event.currentTarget));
      frame.querySelector('[data-activity-stock-alert-trigger]')?.addEventListener('click', () => openInventoryAlert(config.kind));
      frame.querySelectorAll('[data-activity-summary-query]').forEach(tile => {
        const runQuery = () => openSummaryResultsPage(config, tile.dataset.activitySummaryQuery, tile);
        tile.addEventListener('click', runQuery);
        tile.addEventListener('keydown', event => {
          if (!['Enter', ' '].includes(event.key)) return;
          event.preventDefault();
          runQuery();
        });
      });
      frame.querySelectorAll('[data-activity-filter-open]').forEach(button => button.addEventListener('click', () => openDrawer(filterDrawer, button)));
      frame.querySelectorAll('[data-activity-drawer-close]').forEach(button => button.addEventListener('click', () => closeDrawer()));
      overlay.addEventListener('click', () => closeDrawer());
      frame.querySelectorAll('[data-lottery-roster]').forEach(button => button.addEventListener('click', () => {
        closeDrawer(false);
        state.roster = button.dataset.lotteryRoster;
        state.search = '';
        frame.querySelector('[data-activity-search]').value = '';
        frame.querySelectorAll('[data-lottery-roster]').forEach(item => {
          const active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-selected', String(active));
        });
        render();
      }));      frame.querySelectorAll('[data-activity-status]').forEach(button => button.addEventListener('click', () => {
        state.status = button.dataset.activityStatus;
        frame.querySelectorAll('[data-activity-status]').forEach(item => item.classList.toggle('is-active', item === button));
        render();
      }));
      frame.querySelectorAll('[data-activity-period]').forEach(button => button.addEventListener('click', () => {
        state.period = button.dataset.activityPeriod;
        frame.querySelectorAll('[data-activity-period]').forEach(item => item.classList.toggle('is-active', item === button));
        render();
      }));
      frame.querySelector('[data-activity-search]').addEventListener('input', event => { state.search = event.currentTarget.value; render(); });
      frame.querySelectorAll('[data-activity-filter-value]').forEach(button => button.addEventListener('click', () => {
        const group = button.closest('[data-activity-filter-group]');
        const facet = group.dataset.activityFilterGroup;
        const value = button.dataset.activityFilterValue;
        if (!value) state.filters[facet] = [];
        else if (state.filters[facet].includes(value)) state.filters[facet] = state.filters[facet].filter(item => item !== value);
        else state.filters[facet] = [...state.filters[facet], value];
        render();
      }));
      frame.querySelector('[data-activity-filter-reset]').addEventListener('click', () => {
        Object.keys(state.filters).forEach(key => { state.filters[key] = []; });
        render();
      });
      frame.querySelector('[data-activity-filter-apply]').addEventListener('click', () => closeDrawer());
      frame.querySelector('[data-activity-clear]').addEventListener('click', () => {
        state.search = '';
        state.status = '';
        state.period = 'all';
        Object.keys(state.filters).forEach(key => { state.filters[key] = []; });
        frame.querySelector('[data-activity-search]').value = '';
        frame.querySelectorAll('[data-activity-status]').forEach(button => button.classList.toggle('is-active', button.dataset.activityStatus === ''));
        frame.querySelectorAll('[data-activity-period]').forEach(button => button.classList.toggle('is-active', button.dataset.activityPeriod === 'all'));
        render();
      });
      list.addEventListener('click', event => {
        const undrawnCard = event.target.closest('[data-lottery-undrawn-id]');
        if (undrawnCard) {
          const undrawnRecord = state.undrawnRecords.find(item => item.id === undrawnCard.dataset.lotteryUndrawnId);
          const levelEdit = event.target.closest('[data-activity-level-edit]');
          if (undrawnRecord && event.target.closest('[data-edit-area],[data-edit-phone]')) { openMemberStatusEditor(undrawnRecord,event.target); return; }
          if (undrawnRecord && levelEdit) { openMemberLevelEditor(undrawnRecord, levelEdit); return; }
          if (undrawnRecord && event.target.closest('[data-activity-contact]')) showToast(`正在联系${undrawnRecord.actor}`);
          return;
        }
        const card = event.target.closest('[data-activity-record-id]');
        if (!card) return;
        const record = state.records.find(item => item.id === card.dataset.activityRecordId);
        const levelEdit = event.target.closest('[data-activity-level-edit]');
        if (record && event.target.closest('[data-edit-area],[data-edit-phone]')) { openMemberStatusEditor(record,event.target);return; }
        if (levelEdit) { openMemberLevelEditor(record, levelEdit); return; }
        const contact = event.target.closest('[data-activity-contact]');
        if (contact) { showToast(`正在联系${record.actor}`); return; }
        const refund = event.target.closest('[data-activity-refund]');
        if (refund) { openPresaleRefund(config, frame, record, refund, render); return; }
        const action = event.target.closest('[data-activity-action]');
        if (action) {
          const mode = action.dataset.activityAction;
          const claimFacts = claimAuditFacts(record);
          if (mode === 'approved' && (!claimFacts.hasApplicationId || (config.requiresClaimEntry !== false && !claimFacts.hasClaimEntry))) {
            showToast(config.requiresClaimEntry === false ? '缺少申请单号，暂不能通过审核' : '缺少领取入口或申请单号，暂不能通过审核');
            return;
          }
          if (mode === 'approved' && config.supportsMemberAlerts) {
            if (hasConfiguredMemberAlerts(config, record) && !acknowledgedMemberAlerts.has(record.id)) {
              openReview(record, 'reminder', action);
              return;
            }
            if (hasConfiguredMemberAlerts(config, record)) {
              openReview(record, 'approved', action);
              return;
            }
            commitRecord(record, 'approved');
            render();
            showToast(config.approveToast || '审核已通过');
            return;
          }
          openReview(record, mode, action);
          return;
        }
        const more = event.target.closest('[data-activity-more]');
        if (more) {
          actionDrawer.dataset.recordId = record.id;
          const refundButton=actionDrawer.querySelector('[data-activity-menu="refund"]');
          if(refundButton)refundButton.hidden=!canRefundPresaleOrder(config,record);
          actionDrawer.querySelector('[data-activity-action-title]').textContent = record.actor;
          actionDrawer.querySelector('[data-activity-action-subtitle]').textContent = record.title;
          openDrawer(actionDrawer, more);
        }
      });
      actionDrawer.querySelectorAll('[data-activity-menu]').forEach(button => button.addEventListener('click', () => {
        const recordId = actionDrawer.dataset.recordId;
        const menu = button.dataset.activityMenu;
        const originTrigger = drawerTrigger;
        closeDrawer(false);
        const record = state.records.find(item => item.id === recordId);
        if(menu==='refund'&&record&&canRefundPresaleOrder(config,record)){openPresaleRefund(config,frame,record,originTrigger,render);return;}
        if (menu === 'details') {
          if (config.detailsMode === 'profile' && record) {
            openMemberProfileEditor(record, originTrigger);
            return;
          }
          const details = list.querySelector(`[data-activity-record-id="${recordId}"] details`);
          if (details) { details.open = true; details.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); details.querySelector('summary')?.focus({ preventScroll: true }); }
        } else if (menu === 'status' && record) openMemberStatusEditor(record, originTrigger);
        else if (menu === 'service-person' && record) openServicePersonEditor(frame, record, originTrigger, render);
        else if (menu === 'service-history' && record) openServicePersonHistory(frame, record, originTrigger);
        else if (menu === 'history') showToast(config.historyAction);
        else if (menu === 'push') openOtherPush(config, frame, record, originTrigger);
      }));
      reviewLayer.querySelectorAll('[data-activity-review-cancel]').forEach(button => button.addEventListener('click', () => closeReview()));
      reviewLayer.querySelector('[data-activity-review-form]').addEventListener('submit', event => {
        event.preventDefault();
        const record = state.records.find(item => item.id === reviewRecordId);
        if (!record) return;
        const reasonInput = reviewLayer.querySelector('[data-activity-reject-reason]');
        const error = reviewLayer.querySelector('[data-activity-reject-error]');
        const reason = reasonInput.value.trim();
        if (reviewMode === 'reminder') {
          const trigger = reviewTrigger;
          acknowledgedMemberAlerts.add(record.id);
          closeReview(false);
          openReview(record, 'approved', trigger);
          return;
        }
        if (reviewMode === 'rejected' && (Array.from(reason).length < 2 || Array.from(reason).length > 30)) {
          error.textContent = '请填写2—30个字的具体原因';
          error.hidden = false;
          reasonInput.focus();
          return;
        }
        commitRecord(record, reviewMode, reason);
        acknowledgedMemberAlerts.delete(record.id);
        closeReview(false);
        render();
        frame.querySelector('.mss-freegift-list-head')?.focus?.({ preventScroll: true });
        showToast(reviewMode === 'approved' ? (config.approveToast || '审核已通过') : '已标记为未通过');
      });
      reviewLayer.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.preventDefault(); closeReview(); return; }
        if (event.key !== 'Tab') return;
        const focusable = [...reviewLayer.querySelectorAll('button, textarea')].filter(element => !element.disabled && !element.closest('[hidden]'));
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      });
      render();
      showFrame(frame);
      return true;
    }

    return { supports: label => Boolean(configs[label]), open, openQueryPage: (label, mode = 'advanced') => configs[label] && openQueryPage(configs[label], mode), openSummaryResultsPage: (label, mode = 'all') => configs[label] && openSummaryResultsPage(configs[label], mode), stateFor: label => configs[label] ? stateFor(configs[label]) : null };
  }

  window.MerchantActivityAudits = { create, configs, professionalMenus, lotteryActivityHistory, lotteryHistoryPreviewRecords, testing: { makeState, filterSummaryQueryRecords, filterRecords, filterLotteryInventory, filterLotteryUndrawnRecords, commitRecord, cloneConfigRecords, makeQueryState, nextQuerySelection, queryGroups, visibleQueryGroups, recordValues, filterQueryRecords, foldDetailRows, updateMemberProfile, updateMemberStatus, memberLevelTone, memberLevelMeaning, pushLabelFor, pushHistoryFor, applySpecialExpiry, transactionRevenue, refundRevenue, formatRevenue, shouldShowPaidBadge, canRefundPresaleOrder, refundPresaleOrder, claimAuditFacts, memberAlertFacts, memberStatusFacts, hasMemberAlerts, hasConfiguredMemberAlerts, birthdayMonthOptions, lotteryActivityHistory, lotteryHistoryPreviewRecords, lotteryInventoryRecords, lotteryUndrawnRecords } };
})();
