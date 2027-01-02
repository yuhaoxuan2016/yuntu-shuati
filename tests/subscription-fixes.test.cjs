// 网页版订阅题库同类问题整修的离线源码断言（2027-01-02）：直接读源码原文，不手抄实现。
// 覆盖：HomeView 继续刷题/记忆复习/已掌握口径/取消订阅文案；MemoryReviewView 纳入订阅库；
// MixExamView 可选订阅库；WrongView/FavoritesView 补已取消订阅库名；StudyPlanView 失联提示。
// 用法: node tests/subscription-fixes.test.cjs
const fs = require('fs')
const path = require('path')

const read = rel => fs.readFileSync(path.resolve(__dirname, rel), 'utf8').replace(/\r\n/g, '\n')
const home = read('../src/views/HomeView.vue')
const memory = read('../src/views/MemoryReviewView.vue')
const mix = read('../src/views/MixExamView.vue')
const wrong = read('../src/views/WrongView.vue')
const fav = read('../src/views/FavoritesView.vue')
const plan = read('../src/views/StudyPlanView.vue')
const agg = read('../src/lib/records-aggregate.ts')
const pb = read('../src/lib/practicable-banks.ts')

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const check = (cond, m) => cond ? ok(m) : bad(m)
const sliceBetween = (src, start, end) => {
  const i = src.indexOf(start)
  if (i < 0) return ''
  const j = src.indexOf(end, i + start.length)
  return j < 0 ? src.slice(i) : src.slice(i, j)
}

console.log('— ① HomeView：继续刷题支持订阅库')
{
  check(home.includes('const lastPracticeRaw = ref<LastPractice | null>(null)'), '有 lastPracticeRaw')
  check(home.includes('const lastPractice = computed<LastPractice | null>('), 'lastPractice 改为 computed')
  const lp = sliceBetween(home, 'const lastPractice = computed<LastPractice | null>(', '// 2027-01-01')
  check(lp.includes('subs.value.includes(String(p.bank_id))'), '字符串 bank_id 按订阅名单判定')
  check(home.includes('lastPracticeRaw.value = parsed'), 'loadTodayAndLast 写入 lastPracticeRaw')
  check(!home.includes('lastPractice.value = parsed'), '不再直接写 lastPractice.value')
}

console.log('\n— ② HomeView：记忆复习统计纳入订阅题')
{
  const fn = sliceBetween(home, 'async function loadMemoryReviewStats()', '// 题库统计 + 本机存储提醒')
  check(fn.includes('api.listSubscriptions()'), '拉取订阅名单')
  check(fn.includes('api.listQuestions(ref)'), '按订阅库取题')
  check(fn.includes('seenQ'), '按 q.id 去重防双算')
}

console.log('\n— ③ HomeView：已掌握口径 + 取消订阅文案')
{
  check(home.includes('masteredByBank'), '有 masteredByBank 按库计数')
  check(home.includes('usable.has(k)'), 'totalMastered 只计可选库')
  check(home.includes('已有错题与进度会保留'), '取消订阅 toast 新文案')
}

console.log('\n— ④ MemoryReviewView：可选库改为本地+订阅')
{
  check(memory.includes('api.listPracticableBanks()'), '调用 listPracticableBanks')
  check(memory.includes('api.listSubscriptions()') && memory.includes('api.listQuestions(ref)'), '纳入订阅库题目')
  check(!memory.includes('await api.listBanks()'), '不再只用 listBanks')
  check(memory.includes('number | string | null'), 'selectedBankId 放宽为 number | string | null')
  check(memory.includes('String(q.bank_id)'), 'bank_id 比较/映射统一 String')
  check(memory.includes('bankLabel'), '库名走 bankLabel')
}

console.log('\n— ⑤ MixExamView：可选库改为本地+订阅')
{
  check(mix.includes('api.listPracticableBanks()'), '调用 listPracticableBanks')
  check(!mix.includes('computed(() => bankStore.banks)'), '不再只读 bankStore.banks')
  check(mix.includes('BankKey'), '类型放宽到 BankKey')
}

console.log('\n— ⑥ WrongView / FavoritesView：已取消订阅库补真名')
{
  for (const [name, src] of [['WrongView', wrong], ['FavoritesView', fav]]) {
    check(src.includes('（已取消订阅）'), `${name} 标「已取消订阅」`)
    check(src.includes("kind: 'unsubscribed'"), `${name} 标 kind unsubscribed`)
    check(src.includes('listPublicBanks'), `${name} 用云端公共库列表补真名`)
  }
}

console.log('\n— ⑦ StudyPlanView：计划引用已取消订阅库的提示')
{
  check(plan.includes('planMissingBanks'), '有 planMissingBanks computed/模板')
  check(plan.includes('已取消订阅或不可用'), '明示「已取消订阅或不可用」')
}

console.log('\n— ⑧ 模块类型放宽')
{
  check(agg.includes("'unsubscribed'"), 'records-aggregate.ts 含 unsubscribed')
  check(pb.includes("'unsubscribed'"), 'practicable-banks.ts 含 unsubscribed')
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
