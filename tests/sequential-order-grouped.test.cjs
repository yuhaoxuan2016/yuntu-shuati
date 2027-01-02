// 顺序练习按题型归拢的离线断言（2027-01-02）：切真实源码跑，不手抄函数。
// 覆盖：sequentialOrderIndexes 纯函数（切片 exam.ts 的 TYPE_LABELS / groupQuestionsByCategory /
//      sequentialOrderIndexes，注入 stub classifyQuestionType）
//      + PracticeView.vue 源码接线（默认题序 / 筛选 / 模式切换 / 重开 / 恢复进度后重排）。
// 用法: node tests/sequential-order-grouped.test.cjs
const fs = require('fs')
const path = require('path')
const esbuild = require('esbuild')

function loadSequential () {
  const src = fs.readFileSync(path.resolve(__dirname, '../src/lib/exam.ts'), 'utf8').replace(/\r\n/g, '\n')
  const lines = src.split('\n')
  const sliceFrom = (marker) => {
    const start = lines.findIndex(l => l.startsWith(marker))
    if (start < 0) throw new Error(`找不到 ${marker}`)
    if (marker.startsWith('export const ') || marker.startsWith('export interface ')) return lines[start]
    let end = -1
    for (let i = start + 1; i < lines.length; i++) { if (/^\}/.test(lines[i])) { end = i; break } }
    if (end < 0) throw new Error(`找不到 ${marker} 结尾`)
    return lines.slice(start, end + 1).join('\n')
  }
  const parts = [
    sliceFrom('export const TYPE_LABELS'),
    sliceFrom('export interface QuestionTypeGroup'),
    sliceFrom('export function groupQuestionsByCategory'),
    sliceFrom('export function sequentialOrderIndexes'),
  ]
  const code = parts.join('\n').replace(/^export\s+/gm, '')
  const js = esbuild.transformSync(code, { loader: 'ts', target: 'es2020' }).code
  return new Function(`function classifyQuestionType (q) { return q.type }\n${js}\nreturn { groupQuestionsByCategory, sequentialOrderIndexes }`)()
}

const { sequentialOrderIndexes } = loadSequential()

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const eq = (got, want, m) => JSON.stringify(got) === JSON.stringify(want) ? ok(m) : bad(`${m}（实际 ${JSON.stringify(got)}，期望 ${JSON.stringify(want)}）`)

console.log('— ① 纯函数 sequentialOrderIndexes：按题型归拢（组序=首次出现序，组内保原序）')
{
  const mixed = [
    { type: 'single' }, { type: 'multi' }, { type: 'single' }, { type: 'multi' }, { type: 'judge' },
  ]
  eq(sequentialOrderIndexes(mixed), [0, 2, 1, 3, 4], '混合：single/multi 穿插 → 单选归拢在前，多选其后，判断最后')
}
{
  const segmented = [
    { type: 'judge' }, { type: 'judge' }, { type: 'single' }, { type: 'multi' },
  ]
  eq(sequentialOrderIndexes(segmented), [0, 1, 2, 3], '成段：judge→single→multi 原序不变')
}
{
  eq(sequentialOrderIndexes([]), [], '空数组 → []')
}
{
  const spread = [
    { type: 'single' }, { type: 'multi' }, { type: 'judge' }, { type: 'single' }, { type: 'multi' }, { type: 'single' },
  ]
  eq(sequentialOrderIndexes(spread), [0, 3, 5, 1, 4, 2], '组内保原序：single×3 分散时按出现序')
}

console.log('\n— ② PracticeView.vue 源码接线')
{
  const src = fs.readFileSync(path.resolve(__dirname, '../src/views/PracticeView.vue'), 'utf8')
  const hits = (src.match(/sequentialOrderIndexes/g) || []).length
  eq(hits >= 4, true, `sequentialOrderIndexes 出现 ≥ 4 次（实际 ${hits}）`)
  eq(/order\.value = questions\.value\.map\(\(_, i\) => i\)/.test(src), false, '不再有 identity 默认题序 order.value = questions.value.map((_, i) => i)')
  eq(/function alignSequentialOrder\s*\(/.test(src), true, '有 function alignSequentialOrder(')
  eq(/async function restoreAndAlign\s*\(/.test(src), true, '有 async function restoreAndAlign(')
  const callCount = (src.match(/restoreAndAlign\(\)/g) || []).length - 1 // 减掉函数定义本身
  eq(callCount >= 4, true, `restoreAndAlign() 调用 ≥ 4 处（实际 ${callCount}）`)
  const lines = src.split(/\r?\n/)
  const start = lines.findIndex(l => /^(async )?function restoreProgress\s*\(/.test(l))
  eq(start >= 0, true, 'function restoreProgress( 仍在')
  let end = -1
  for (let i = start + 1; i < lines.length; i++) { if (/^\}/.test(lines[i])) { end = i; break } }
  const body = end >= 0 ? lines.slice(start, end + 1).join('\n') : ''
  eq(body.length > 0 && !/sequentialOrderIndexes/.test(body), true, 'restoreProgress 函数体不含 sequentialOrderIndexes')
  eq(/const orderedQuestions = computed\(\(\) => order\.value\.map\(i => questions\.value\[i\]\)/.test(src), true, '有 orderedQuestions（order → 题）')
  eq(/const navGroups = computed\(\(\) => groupQuestionsByCategory\(orderedQuestions\.value\)\)/.test(src), true, 'navGroups 按 orderedQuestions 分组（跟当前题序同号）')
  eq(/groupQuestionsByCategory\(displayQuestions\.value\)/.test(src), false, 'navGroups 不再用 displayQuestions（题库原序）分组')
  eq(/getDotClass\(i, orderedQuestions\[i\]\?\.id\)/.test(src), true, '圆点高亮 qid 取自 orderedQuestions')
  eq(/function goToQuestion\(orderIdx: number\)/.test(src), true, 'goToQuestion 改为直接收 order 位置号')
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
