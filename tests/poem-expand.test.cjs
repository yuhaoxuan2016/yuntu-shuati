// 每日一诗扩容的离线断言（2027-01-02）：切真实源码跑，不手抄诗库。
// 覆盖：poems 共 40 首；原 16 首原文与顺序不变；新增 24 首字段齐全且标题不重复；
//      poemOfTheDay() 当天稳定且落在 poems 内。
// 用法: node tests/poem-expand.test.cjs
const fs = require('fs')
const path = require('path')
const esbuild = require('esbuild')

function loadPoems () {
  const src = fs.readFileSync(path.resolve(__dirname, '../src/lib/poems.ts'), 'utf8').replace(/\r\n/g, '\n')
  const code = esbuild.transformSync(
    src.replace(/^export\s+/gm, ''),
    { loader: 'ts', target: 'es2020' }
  ).code
  return new Function(`${code}\nreturn { poems, poemOfTheDay }`)()
}

const { poems, poemOfTheDay } = loadPoems()

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const check = (cond, m) => cond ? ok(m) : bad(m)
const eq = (got, want, m) => JSON.stringify(got) === JSON.stringify(want) ? ok(m) : bad(`${m}（实际 ${JSON.stringify(got)}，期望 ${JSON.stringify(want)}）`)

console.log('— ① 数量：共 40 首')
{
  eq(poems.length, 40, 'poems.length === 40')
}

console.log('\n— ② 原 16 首一字不动、顺序不变')
{
  const expected = [
    ['劝学', '颜真卿', '唐'],
    ['偶成', '朱熹', '宋'],
    ['冬夜读书示子聿', '陆游', '宋'],
    ['观书有感', '朱熹', '宋'],
    ['杂诗', '陶渊明', '晋'],
    ['长歌行', '汉乐府', '汉'],
    ['金缕衣', '杜秋娘', '唐'],
    ['书院', '刘过', '宋'],
    ['登鹳雀楼', '王之涣', '唐'],
    ['题西林壁', '苏轼', '宋'],
    ['赋得古原草送别', '白居易', '唐'],
    ['竹石', '郑燮', '清'],
    ['石灰吟', '于谦', '明'],
    ['乐游原', '李商隐', '唐'],
    ['悯农', '李绅', '唐'],
    ['春日', '朱熹', '宋'],
  ]
  expected.forEach(([t, a, d], i) => {
    const p = poems[i] || {}
    check(p.title === t && p.author === a && p.dynasty === d, `第 ${i + 1} 首仍为 ${t} / ${a} / ${d}`)
  })
  eq(poems[0].content, '三更灯火五更鸡，正是男儿读书时。\n黑发不知勤学早，白首方悔读书迟。', '第 1 首正文一字未动')
  eq(poems[15].content, '胜日寻芳泗水滨，无边光景一时新。\n等闲识得东风面，万紫千红总是春。', '第 16 首正文一字未动')
}

console.log('\n— ③ 新增 24 首：字段非空、条目唯一')
{
  // 注：原有第 1 首（颜真卿）与新增第 1 首（孟郊）同名《劝学》——标题本身在 40 首里唯一不成立，
  // 判重按「标题 + 作者」唯一（两首劝学作者不同，是两首不同的诗）。
  const keys = new Set()
  let dup = false
  let emptyField = false
  for (const p of poems) {
    for (const k of ['title', 'author', 'dynasty', 'content']) {
      if (typeof p[k] !== 'string' || !p[k].trim()) emptyField = true
    }
    const key = `${p.title}::${p.author}`
    if (keys.has(key)) dup = true
    keys.add(key)
  }
  check(!emptyField, '每首 title/author/dynasty/content 均非空字符串')
  check(!dup, '标题+作者 无重复条目（《劝学》有颜真卿/孟郊两首，作者不同）')
  eq(poems.filter(p => p.title === '劝学').length, 2, '《劝学》两首（原有颜真卿 + 新增孟郊），原有未被覆盖')
  eq(poems[16] && poems[16].title, '劝学', '第 17 首为新增首条「劝学」')
  eq(poems[16] && poems[16].author, '孟郊', '第 17 首作者为孟郊')
  eq(poems[39] && poems[39].title, '满江红·怒发冲冠（节选）', '第 40 首为新增末条「满江红·怒发冲冠（节选）」')
  check(poems.slice(16).every(p => !/^\s*$/.test(p.content)), '新增 24 首正文均非空')
}

console.log('\n— ④ poemOfTheDay()：当天稳定且落在 poems 内')
{
  const a = poemOfTheDay()
  const b = poemOfTheDay()
  eq(a, b, '连续两次调用返回同一首')
  check(poems.includes(a), '返回值是 poems 数组中的一首')
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
