// 网页版列表搜索的离线断言（2027-01-01）：切**真实源码**跑，不手抄函数。
// 覆盖：filterBankGroups 纯函数（空词/大小写/计数/丢弃空组/不改入参）
//      + WrongView.vue / FavoritesView.vue 源码接线（防止只改一端或漏掉过滤后下标）。
// 用法: node tests/web-search.test.cjs
const fs = require('fs')
const path = require('path')
const esbuild = require('esbuild')

const FILES = ['../src/lib/practicable-banks.ts', '../src/lib/records-aggregate.ts'].map(p => path.resolve(__dirname, p))

function loadModules () {
  const parts = FILES.map(f => fs.readFileSync(f, 'utf8'))
  const src = parts
    .map(s => s.split('\n').filter(l => !/^\s*import\s/.test(l)).join('\n'))
    .join('\n')
    .replace(/^export\s+/gm, '')
  const js = esbuild.transformSync(src, { loader: 'ts', target: 'es2020' }).code
  return new Function(`${js}\nreturn { buildPracticableBanks, bankLabel, findBank, groupRecords, filterBankGroups }`)()
}

const { buildPracticableBanks, groupRecords, filterBankGroups } = loadModules()

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const eq = (got, want, m) => JSON.stringify(got) === JSON.stringify(want) ? ok(m) : bad(`${m}（实际 ${JSON.stringify(got)}，期望 ${JSON.stringify(want)}）`)

const LOCAL = [{ id: 6, name: '我导入的库', question_count: 40 }]
const SUBS = ['lquiz_banks_14']
const PUBS = [{ _id: 'lquiz_banks_14', name: '变电安规2026', question_count: 1134 }]

console.log('— ① filterBankGroups：空搜索词原样返回')
{
  const banks = buildPracticableBanks(LOCAL, SUBS, PUBS)
  const rows = [
    { bank_id: 6, question_id: 1, created_at: 1758000000000 },
    { bank_id: 6, question_id: 2, created_at: 1758000001000 },
    { bank_id: 'lquiz_banks_14', question_id: 11, created_at: 1758000002000 },
  ]
  const qs = {
    '6': [{ id: 1, stem: 'Alpha 题干' }, { id: 2, stem: 'Beta 题干' }],
    'lquiz_banks_14': [{ id: 11, stem: 'Gamma 题干' }],
  }
  const groups = groupRecords(rows, banks, qs)
  eq(filterBankGroups(groups, '').length, groups.length, '空串 kw 返回同样组数')
  eq(filterBankGroups(groups, '   ').length, groups.length, '纯空白 kw 返回同样组数')
  const same = filterBankGroups(groups, '')
  eq(same.map(g => [g.key, g.count]), groups.map(g => [g.key, g.count]), '组与 count 不变')
  eq(filterBankGroups(groups, undefined).length, groups.length, 'undefined 也不炸、原样返回')
}

console.log('\n— ② filterBankGroups：大小写不敏感 + 就地过滤 + 丢弃空组')
{
  const banks = buildPracticableBanks(LOCAL, SUBS, PUBS)
  const rows = [
    { bank_id: 6, question_id: 1, created_at: 1758000000000 },
    { bank_id: 6, question_id: 2, created_at: 1758000001000 },
    { bank_id: 'lquiz_banks_14', question_id: 11, created_at: 1758000002000 },
    { bank_id: 'lquiz_banks_14', question_id: 12, created_at: 1758000003000 },
  ]
  const qs = {
    '6': [{ id: 1, stem: 'Alpha 题干' }, { id: 2, stem: 'Beta 题干' }],
    'lquiz_banks_14': [{ id: 11, stem: 'aBc 包含关键词' }, { id: 12, stem: 'ABC 大写也有' }],
  }
  const groups = groupRecords(rows, banks, qs)
  const snapshot = JSON.stringify(groups)

  const hit = filterBankGroups(groups, 'abc')
  eq(hit.length, 1, '只有含 abc 的订阅库组留下（本地库被丢弃）')
  eq(hit[0].key, 'lquiz_banks_14', '留下的是订阅库组')
  eq(hit[0].items.map(i => i.qid).sort((a, b) => a - b), [11, 12], '大小写混写/大写都能命中')
  eq(hit[0].count, 2, 'count 跟着过滤后 items 长度变')
  eq(filterBankGroups(groups, '  ALPHA ').map(g => [String(g.key), g.count]), [['6', 1]], '首尾空格 + 大小写都被忽略')
  eq(filterBankGroups(groups, '不存在 的关键词').length, 0, '全都匹配不上时返回空数组')

  eq(JSON.stringify(groups), snapshot, '调用前后原 groups 的 JSON 完全不变（不改入参）')
}

console.log('\n— ③ WrongView.vue 源码接线')
{
  const src = fs.readFileSync(path.resolve(__dirname, '../src/views/WrongView.vue'), 'utf8')
  eq(/filterBankGroups/.test(src), true, '引用了 filterBankGroups')
  eq(/shownGroups/.test(src), true, '聚合态 pending 用了 shownGroups')
  eq(/shownMasteredGroups/.test(src), true, '聚合态 mastered 用了 shownMasteredGroups')
  eq(/filteredMasteredIds/.test(src), true, '单库 mastered 走 filteredMasteredIds')
  eq(/v-model="searchKw"/.test(src), true, '模板绑定了 searchKw 搜索框')
  eq(/没有匹配的题目/.test(src), true, '无匹配提示文案存在')
  eq(/searchKw\.value\.trim\(\)/.test(src), true, '空文案区分了「有搜索词」')
  eq(/shownGroups\.length/.test(src), true, '聚合空态判断用了过滤后的 shownGroups.length')
  eq(/v-for="g in \(tab === 'pending' \? shownGroups : shownMasteredGroups\)"/.test(src), true, '聚合列表渲染过滤后的组')
}

console.log('\n— ④ FavoritesView.vue 源码接线')
{
  const src = fs.readFileSync(path.resolve(__dirname, '../src/views/FavoritesView.vue'), 'utf8')
  eq(/filterBankGroups/.test(src), true, '引用了 filterBankGroups')
  eq(/shownFavGroups/.test(src), true, '聚合态用了 shownFavGroups')
  eq(/shownFavQuestions/.test(src), true, '单库态用了 shownFavQuestions')
  eq(/v-model="searchKw"/.test(src), true, '模板绑定了 searchKw 搜索框')
  eq(/favoriteIds\.indexOf\(/.test(src), true, '筛选后点击按下标回原数组取（防错位）')
  eq(/没有匹配的题目/.test(src), true, '无匹配提示文案存在')
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
