// 网页版学习统计对订阅题库总题数的离线源码断言（2027-01-02）：直接读源码原文，不手抄实现。
// 覆盖：api.bankStats 字符串 bankId 走云端题数；exam.ts 的 fetchPublicBankQuestionCount；
// StatsView.vue 消费者未被改坏。
// 用法: node tests/stats-subscription-total.test.cjs
const fs = require('fs')
const path = require('path')

const read = rel => fs.readFileSync(path.resolve(__dirname, rel), 'utf8').replace(/\r\n/g, '\n')
const apiSrc = read('../src/utils/api.ts')
const examSrc = read('../src/lib/exam.ts')
const statsSrc = read('../src/views/StatsView.vue')

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const check = (cond, m) => cond ? ok(m) : bad(m)

console.log('— ① api.ts：bankStats 补订阅分支')
{
  check(/async bankStats\(bankId: number \| string\): Promise<\{[^}]*\}> \{\n/.test(apiSrc), 'bankStats 为多行实现')
  check(/const base = await idb\.bankStats\(bankId\)/.test(apiSrc), '先取本地统计 base')
  check(/typeof bankId === 'string'/.test(apiSrc), '字符串 bankId 走订阅分支')
  check(/fetchPublicBankQuestionCount\(bankId\)/.test(apiSrc), '调用 fetchPublicBankQuestionCount(bankId)')
  check(/return \{ \.\.\.base, total \}/.test(apiSrc), '保留本地统计并覆盖 total')
  check(/return base\n/.test(apiSrc), '数字分支直返 base')
  check(!/async bankStats\([^)]*\)[^{]*\{ return idb\.bankStats\(bankId\) \},/.test(apiSrc), '旧的一行直返已移除（反向对照）')
}

console.log('\n— ② exam.ts：fetchPublicBankQuestionCount')
{
  check(/export async function fetchPublicBankQuestionCount\(/.test(examSrc), '导出了 fetchPublicBankQuestionCount')
  check(/fetchPublicBankMeta\(bankRef\)/.test(examSrc), '优先读题库元信息')
  check(/question_count/.test(examSrc), '元信息取 question_count')
  check(/\.count\(\), 15000, '统计题目数'\)/.test(examSrc), '缺失时退回 count 查询同口径')
  check(/visibility: 'public', bank_ref: bankRef/.test(examSrc), 'count 查询条件与公共题库一致')
}

console.log('\n— ③ StatsView.vue：消费者未被改坏')
{
  check(/const bankId = resolveBankId\(route\.params\.bankId\)/.test(statsSrc), '仍解析 bankId')
  check(/stats\.value = await api\.bankStats\(bankId\)/.test(statsSrc), '仍调用 api.bankStats(bankId)')
  check(/stats\.total === 0/.test(statsSrc), '学习建议空题分支仍在')
  check(/Math\.max\(0, stats\.value\.total - stats\.value\.practiced\)/.test(statsSrc), '未练习仍按 total - practiced 计算')
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
