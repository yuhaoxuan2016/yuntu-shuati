// 网页版首页头部计数口径的离线源码断言（2027-01-01）：直接读 HomeView.vue 原文，不手抄实现。
// 覆盖：题库数/题数 = 本地库 + 订阅的公共题库（同名去重）；已掌握 = 全量已掌握记录数。
// 用法: node tests/home-header-count.test.cjs
const fs = require('fs')
const path = require('path')

const src = fs.readFileSync(path.resolve(__dirname, '../src/views/HomeView.vue'), 'utf8').replace(/\r\n/g, '\n')

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const check = (cond, m) => cond ? ok(m) : bad(m)
const sliceBetween = (start, end) => {
  const i = src.indexOf(start)
  if (i < 0) return ''
  const j = src.indexOf(end, i + start.length)
  return j < 0 ? src.slice(i) : src.slice(i, j)
}

console.log('— ① 模板：题库数绑 totalBankCount，不再直接绑 bankStore.banks.length')
{
  check(/共 <b>\{\{ totalBankCount \}\}<\/b> 个题库/.test(src), '模板「个题库」前绑定 totalBankCount')
  check(!/bankStore\.banks\.length \}\}<\/b> 个题库/.test(src), '「个题库」前不再直接绑 bankStore.banks.length')
  check(/\{\{ totalQuestions \}\}/.test(src), '题数仍绑 totalQuestions')
  check(/\{\{ totalMastered \}\}/.test(src), '已掌握仍绑 totalMastered')
}

console.log('\n— ② 题库数 / 题数：本地 + 订阅公共库（同名去重）')
{
  check(/const subscribedExtraBanks = computed\(/.test(src), '有 subscribedExtraBanks computed')
  check(/const totalBankCount = computed\(/.test(src), '有 totalBankCount computed')
  const extra = sliceBetween('const subscribedExtraBanks = computed(', 'const totalBankCount = computed(')
  check(/bankStore\.banks\.map\(/.test(extra), '去重时读取本地题库名')
  check(/new Set\(/.test(extra), '用 Set 按名去重')
  check(/subscribedBanks\.value\.filter\(/.test(extra), '取 subscribedBanks 中本地没有的库')
  const bankCount = sliceBetween('const totalBankCount = computed(', 'const totalQuestions = computed(')
  check(/bankStore\.banks\.length/.test(bankCount) && /subscribedExtraBanks\.value\.length/.test(bankCount), 'totalBankCount = 本地库数 + 订阅补充库数')

  const tq = sliceBetween('const totalQuestions = computed(', '// 2027-01-01：已掌握改为全量已掌握记录数')
  check(/bankStore\.banks\.reduce\(/.test(tq), 'totalQuestions 仍累加本地库题数')
  check(/subscribedExtraBanks\.value\.reduce\(/.test(tq), 'totalQuestions 也累加订阅补充库题数')
  check(/question_count/.test(tq), '题数取 question_count 字段')
}

console.log('\n— ③ 已掌握：与「我的题库」（本地+订阅）同口径')
{
  check(/const totalMastered = computed\(\(\) => \{/.test(src), 'totalMastered 定义为 computed 块（按可选库过滤）')
  const tm = sliceBetween('const totalMastered', 'function toggleMenu')
  check(/bankStore\.banks\.map/.test(tm), 'totalMastered 读取本地题库 id')
  check(/subs\.value\.map/.test(tm), 'totalMastered 读取订阅库 id')
  check(/usable\.has\(k\)/.test(tm), 'totalMastered 只累加可选库的已掌握数')
  check(/const masteredByBank = ref<Map<string, number>>\(new Map\(\)\)/.test(src), '有 masteredByBank 按库计数')
  check(!/for \(const s of bankStatsMap\.value\.values\(\)\) m \+= s\.mastered/.test(src), '旧的 bankStatsMap 累加实现已移除')
  check(/const recordCounts = ref\(\{ wrong: 0, fav: 0, mastered: 0 \}\)/.test(src), 'recordCounts 初始值含 mastered: 0')
  const lrc = sliceBetween('async function loadRecordCounts ()', 'loadRecordCounts()\n')
  check(/api\.listAllMasteredRecords\(\)/.test(lrc), 'loadRecordCounts 调用了 api.listAllMasteredRecords()')
  check(/mastered: \(m \|\| \[\]\)\.length/.test(lrc), 'mastered 计数取记录数组长度')
  check(/masteredByBank\.value = mb/.test(lrc), 'loadRecordCounts 写回 masteredByBank')
  check(/mb\.set\(k/.test(lrc), 'loadRecordCounts 按 bank_id 累加')
}

console.log('\n— ④ 本地题库统计保留（未被误删）')
{
  check(/function loadBankStatsAndTip/.test(src), 'loadBankStatsAndTip 仍存在')
  check(/const bankStatsMap = ref<Map<number, Stats>>\(new Map\(\)\)/.test(src), 'bankStatsMap 仍存在')
  check(/recordCounts\.wrong/.test(src) && /recordCounts\.fav/.test(src), '错题/收藏计数消费者未受影响')
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
