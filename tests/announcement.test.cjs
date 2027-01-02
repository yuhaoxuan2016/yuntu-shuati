// 首页公告栏（云读）接线与源码断言（2027-01-02）：直接读原文，不手抄实现。
// 覆盖：exam.ts 的 fetchAnnouncement；HomeView.vue 的导入/状态/加载/两处 allSettled/模板/CSS；
//      dbBackup 的 HOT_COLLECTIONS 含 announcements。
// 用法: node tests/announcement.test.cjs
const fs = require('fs')
const path = require('path')

let failed = 0
const ok = m => console.log('   ✓ ' + m)
const bad = m => { console.log('   ✗ ' + m); failed++ }
const check = (cond, m) => cond ? ok(m) : bad(m)

const read = (rel) => fs.readFileSync(path.resolve(__dirname, '..', rel), 'utf8').replace(/\r\n/g, '\n')

console.log('— ① src/lib/exam.ts：fetchAnnouncement')
{
  const src = read('src/lib/exam.ts')
  check(/export async function fetchAnnouncement\s*\(/.test(src), '导出 export async function fetchAnnouncement')
  check(/collection\('announcements'\)/.test(src), "读取 collection('announcements')")
  check(/\.where\(\{ _id: 'main' \}\)/.test(src), "按 .where({ _id: 'main' }) 读 main 文档")
  check(/active === false/.test(src), 'active === false 时视为无公告')
  check(/AnnouncementInfo/.test(src), '含 AnnouncementInfo 类型')
  check(/updatedAt/.test(src), '含 updatedAt 字段')
  check(/return null/.test(src), '失败或无公告返回 null')
  check(!/announcements[\s\S]{0,900}return ''/.test(src), "fetchAnnouncement 不再返回 ''")
  check(/Promise<AnnouncementInfo \| null>/.test(src), '返回类型为 Promise<AnnouncementInfo | null>')
}

console.log('\n— ② src/views/HomeView.vue：公告栏接线')
{
  const src = read('src/views/HomeView.vue')
  check(/import \{[^}]*\bfetchAnnouncement\b[^}]*\} from '\.\.\/lib\/exam'/.test(src), '从 ../lib/exam 导入 fetchAnnouncement')
  check(/const announcement = ref<\{ text: string; updatedAt: number \} \| null>\(null\)/.test(src), 'const announcement = ref<{ text, updatedAt } | null>(null)')
  check(/const announcementDate = computed\(/.test(src), 'computed announcementDate')
  check(/\.notice-date\s*\{/.test(src), '.notice-date 样式')
  check(/<span v-if="announcementDate" class="notice-date"> · \{\{ announcementDate \}\}<\/span>/.test(src), '模板 span.notice-date 含 · {{ announcementDate }}')
  check(/\{\{ announcement\.text \}\}/.test(src), '模板渲染 announcement.text')
  check(/async function loadAnnouncement\s*\(/.test(src), '定义 async function loadAnnouncement')
  check(/announcement\.value = await fetchAnnouncement\(\)/.test(src), 'loadAnnouncement 调 fetchAnnouncement')
  const allSettledBlocks = src.match(/Promise\.allSettled\(\[[\s\S]*?\]\)/g) || []
  const withLoad = allSettledBlocks.filter(b => /\bloadAnnouncement\(\),/.test(b))
  check(withLoad.length >= 2, `loadAnnouncement() 在 Promise.allSettled 中出现 ≥ 2 次（实际 ${withLoad.length} 处：onMounted + refreshAfterSync）`)
  check(/v-if="announcement"/.test(src), '模板 v-if="announcement"')
  check(/📢 公告/.test(src), '模板含「📢 公告」')
  check(/class="notice-card"/.test(src), '模板 class="notice-card"')
  check(/\.notice-content\s*\{[^}]*white-space:\s*pre-wrap/.test(src), '.notice-content 样式含 white-space: pre-wrap')
  const tpl = src.slice(0, src.indexOf('<script setup'))
  const noticeIdx = tpl.indexOf('class="notice-card"')
  const poemIdx = tpl.indexOf('class="poem-card"')
  check(noticeIdx >= 0 && poemIdx > noticeIdx, '公告栏模板位于每日一诗卡之前')
}

console.log('\n— ③ functions/dbBackup/index.js：HOT_COLLECTIONS 含 announcements')
{
  const src = read('functions/dbBackup/index.js')
  const m = src.match(/const HOT_COLLECTIONS\s*=\s*\[([\s\S]*?)\]/)
  check(!!m, '找到 HOT_COLLECTIONS 数组')
  const body = m ? m[1] : ''
  check(/'announcements'/.test(body), "HOT_COLLECTIONS 列表含 'announcements'")
}

console.log(failed ? `\n有失败：${failed} 项` : '\n全绿')
process.exit(failed ? 1 : 0)
