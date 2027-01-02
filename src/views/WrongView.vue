<template>
  <div class="wrong">
    <h2>错题本（{{ isGlobal ? globalTotal : wrongIds.length }} 题）<template v-if="isGlobal"> · 全部题库</template></h2>

    <div class="tabs">
      <button :class="{ active: tab === 'pending' }" @click="tab = 'pending'">待重练（{{ isGlobal ? globalTotal : wrongIds.length }}）</button>
      <button :class="{ active: tab === 'mastered' }" @click="tab = 'mastered'">已掌握（{{ isGlobal ? globalMasteredTotal : masteredIds.length }}）</button>
    </div>

    <div class="list-search">
      <input v-model="searchKw" type="text" placeholder="搜索题干关键词" />
    </div>

    <!-- 聚合态：按库分组，组头能跳回单库（跨库连续重练这轮不做） -->
    <template v-if="isGlobal">
      <div v-if="!(tab === 'pending' ? shownGroups.length : shownMasteredGroups.length)" class="empty">
        {{ tab === 'pending' ? (kwNorm ? '没有匹配的题目' : '暂无错题，继续加油！') : (kwNorm ? '没有匹配的题目' : '还没有已掌握的错题') }}
      </div>
      <section v-for="g in (tab === 'pending' ? shownGroups : shownMasteredGroups)" :key="String(g.key)" class="bank-group">
        <h3 class="group-head">
          <span class="group-name">{{ g.name }}<span class="group-count">· {{ g.count }}</span></span>
          <router-link class="group-link" :to="`/wrong/${encodeURIComponent(String(g.key))}`">只看这个库</router-link>
        </h3>
        <p v-if="g.unreachable" class="hint">该库题目暂时取不到（离线或云端失败），这里只显示数量。</p>
        <ul class="wrong-list">
          <li v-for="it in g.items" :key="String(g.key) + ':' + it.qid" class="wrong-item">
            <span class="item-preview">{{ it.preview || `第 ${it.qid} 题` }}</span>
            <span v-if="it.totalWrong" class="wrong-count-tag" :class="{ stubborn: it.totalWrong >= 3 }">🔁 做错 {{ it.totalWrong }} 次</span>
            <span v-if="threshold > 0 && it.streak" class="streak-tag" :class="{ near: it.streak >= threshold - 1 }">✅ 连对 {{ it.streak }}/{{ threshold }}</span>
            <template v-if="tab === 'pending'">
              <button class="quick-master-btn" title="标记已掌握" @click.stop="gMarkMastered(g.key, it.qid)">✓ 掌握</button>
              <button class="quick-del-btn" title="删除记录" @click.stop="gRemove(g.key, it.qid)">🗑</button>
            </template>
            <button v-else class="restore-btn" @click.stop="gRestore(g.key, it.qid)">放回错题</button>
          </li>
        </ul>
      </section>
    </template>

    <div v-else-if="tab === 'pending'">
      <!-- 错题分类筛选 -->
      <div class="wrong-filter">
        <div class="filter-label">按题型筛选：</div>
        <div class="filter-tags">
          <button 
            v-for="type in questionTypes" 
            :key="type.value"
            :class="{ active: selectedType === type.value }"
            @click="selectedType = type.value"
          >
            {{ type.label }} ({{ type.count }})
          </button>
        </div>
        <!-- 2026-10-03：顽固筛选——用户要能定位「错得多的题」 -->
        <div class="filter-tags stubborn-row">
          <button :class="{ active: stubbornOnly }" @click="stubbornOnly = !stubbornOnly">
            {{ stubbornOnly ? '✓ 只看顽固 · 再点取消' : '🔥 只看顽固（' + stubbornCount + '）' }}
          </button>
        </div>
      </div>

      <!-- 错题统计 -->
      <div class="wrong-stats">
        <div class="stat-item">
          <span class="stat-value">{{ filteredWrongIds.length }}</span>
          <span class="stat-label">错题数</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">{{ masteredIds.length }}</span>
          <span class="stat-label">已掌握</span>
        </div>
        <div class="stat-item">
          <span class="stat-value">{{ masteryRate }}%</span>
          <span class="stat-label">掌握率</span>
        </div>
      </div>

      <div class="actions-bar">
        <button v-if="filteredWrongIds.length && !practicing" @click="start">错题重练</button>
        <button v-if="practicing" @click="exitPractice">退出重练</button>
      </div>

      <QuestionCard
        v-if="practicing && current"
        :key="current.id"
        :question="current"
        :index="idx"
        :favorited="favoriteIds.has(current.id)"
        :hide-edit="hideEdit"
        @answered="onAnswered"
        @next="next"
        @toggle-favorite="onToggleFavorite"
      />

      <div v-if="practicing && current" class="quick-actions">
        <button class="master-btn" @click="markMastered(current.id)">标记已掌握</button>
      </div>

      <div v-else-if="!filteredWrongIds.length" class="empty">{{ emptyText }}</div>

      <!-- 错题列表 -->
      <ul v-else class="wrong-list">
        <li
          v-for="(id, index) in filteredWrongIds"
          :key="id"
          @click="jumpToQuestion(id)"
          class="wrong-item"
          :class="{ active: practicing && current && current.id === id }"
        >
          <span class="item-index">{{ index + 1 }}</span>
          <span class="item-preview">{{ getQuestionPreview(id) }}</span>
          <span v-if="totalWrongMap.get(id)" class="wrong-count-tag" :class="{ stubborn: (totalWrongMap.get(id) || 0) >= 3 }">🔁 做错 {{ totalWrongMap.get(id) }} 次</span>
          <span v-if="threshold > 0 && streakMap.get(id)" class="streak-tag" :class="{ near: (streakMap.get(id) || 0) >= threshold - 1 }">✅ 连对 {{ streakMap.get(id) }}/{{ threshold }}</span>
          <button class="quick-master-btn" title="标记已掌握" @click.stop="markMastered(id)">✓ 掌握</button>
          <button class="quick-del-btn" title="删除记录" @click.stop="removeWrong(id)">🗑</button>
        </li>
      </ul>
    </div>

    <div v-else>
      <div v-if="!masteredIds.length" class="empty">还没有已掌握的错题</div>
      <template v-else>
        <div class="actions-bar">
          <button v-if="!practicing" @click="startMastered">已掌握重练</button>
          <button v-if="practicing" @click="exitPractice">退出重练</button>
        </div>

        <QuestionCard
          v-if="practicing && current"
          :key="current.id"
          :question="current"
          :index="idx"
          :favorited="favoriteIds.has(current.id)"
          :hide-edit="hideEdit"
          @answered="onAnswered"
          @next="next"
          @toggle-favorite="onToggleFavorite"
        />

        <div v-if="practicing && current" v-show="practiceMode === 'pending'" class="quick-actions">
          <button class="master-btn" @click="markMastered(current.id)">标记已掌握</button>
        </div>

        <p v-if="!practicing" class="hint">已掌握 {{ masteredIds.length }} 题 · 点击题目可重做（答错会自动移回错题本）</p>
        <p v-if="!practicing && masteredIds.length && !filteredMasteredIds.length" class="hint">没有匹配的题目</p>
        <ul v-if="!practicing" class="mastered-list">
          <li v-for="id in filteredMasteredIds" :key="id" @click="jumpToMastered(id)" class="mastered-item">
            <span>{{ getQuestionPreview(id) }}</span>
            <span v-if="totalWrongMap.get(id)" class="wrong-count-tag" :class="{ stubborn: (totalWrongMap.get(id) || 0) >= 3 }">🔁 曾错 {{ totalWrongMap.get(id) }} 次</span>
            <button class="restore-btn" @click.stop="restoreToPending(id)">放回错题</button>
            <button class="quick-del-btn" title="删除记录" @click.stop="removeMastered(id)">🗑</button>
          </li>
        </ul>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api, Question, resolveBankId } from '../utils/api'
import { toastError, toastSuccess, toastInfo } from '../utils/toast'
import QuestionCard from '../components/QuestionCard.vue'
import { classifyQuestionType } from '../lib/exam'
import { groupRecords, loadQuestionsByBank, filterBankGroups, type BankGroup } from '../lib/records-aggregate'
import { sortByWrongCountDesc, STUBBORN_MIN } from '../lib/wrong-order'

const route = useRoute()
// 2026-09-27 订阅模式：路由参数可能是本地库数字 id，也可能是公共题库 bankRef（字符串 _id）。
// 2026-09-29：**不带参数＝跨库聚合视图**（按库分组）。单库分支的行为逐字不变。
const bankId = route.params.bankId ? resolveBankId(route.params.bankId) : null
const isGlobal = bankId === null
// 2026-10-05：订阅库（bankRef 字符串，题目在线读、本地无行）不显示 ✎ 编辑入口。
//   保存会无条件 put 到本地 questions 表，订阅题 id 是云端 `_local_id`，与本地自增 id 同域时会覆盖
//   本地同号题；且写出的行 listAllQuestions 遍历不到 ⇒ 改动推不上云。本地库行为不变。
const hideEdit = typeof bankId === 'string'
// 下面这些单库路径（重练/答后落库/标记掌握/删除/取消收藏）只在**带 :bankId** 时可达：
// 聚合分支的模板里不给它们入口，行内操作走 gMarkMastered/gRemove/gRestore（库号从每一行取）。
// 将来若给聚合态加「跨库重练」，这些 bankId! 必须改成按行取库号，否则会把记录写进错误的库。
const allQuestions = ref<Question[]>([])
const wrongIds = ref<number[]>([])
const masteredIds = ref<number[]>([])
const favoriteIds = ref<Set<number>>(new Set())
// 聚合态：每组记录自带 bankKey（页面级单一 bankId 在跨库时不成立，写错库就是数据事故）
const groups = ref<BankGroup[]>([])
const masteredGroups = ref<BankGroup[]>([])
const streakMap = ref<Map<number, number>>(new Map())  // 错题 id → 连续答对次数
const totalWrongMap = ref<Map<number, number>>(new Map())  // 错题/已掌握 id → 累计做错次数（顽固错题统计）
const threshold = ref(0)                               // 自动掌握阈值（0=关闭）
const practicing = ref(false)
const queue = ref<number[]>([])
const idx = ref(0)
// 2026-09-15 修复(P1-35)：已掌握重练答错时当前项会被移出队列，但后面的题随之前移补位——
// 此时「下一题」不能照旧 idx++（队列 [A,B,C]、idx=0 答错 A → 队列 [B,C] → idx++ → 1 → C，
// B 被静默跳过）。用标志在 next() 里跳过这一次自增。
let currentRemovedFromQueue = false
const current = ref<Question | null>(null)
const tab = ref<'pending' | 'mastered'>('pending')
const practiceMode = ref<'pending' | 'mastered'>('pending')  // 当前练习队列来源：待重练 / 已掌握重练
const selectedType = ref<string>('all')  // 选中的题型筛选
const searchKw = ref('')
const kwNorm = computed(() => searchKw.value.trim().toLowerCase())
// 2026-10-03：只看顽固（错 STUBBORN_MIN 次以上）——让「错得最多的题」可直接定位
const stubbornOnly = ref(false)
const stubbornCount = computed(() => wrongIds.value.filter(id => (totalWrongMap.value.get(id) || 0) >= STUBBORN_MIN).length)

// 计算题型分类
// 2026-08-22 修复：此前用 q.type 判断——云端判断题存 type:'single' + ["正确","错误"]（历史格式），
// 「判断题」筛选永远 0 题。改用 classifyQuestionType 内容识别（与练习页/PracticeView 一致）
const questionTypes = computed(() => {
  const types: { value: string; label: string; count: number }[] = [
    { value: 'all', label: '全部', count: wrongIds.value.length }
  ]

  const typeMap = new Map<string, number>()
  for (const id of wrongIds.value) {
    const q = allQuestions.value.find(q => q.id === id)
    if (q) {
      const type = classifyQuestionType(q)
      typeMap.set(type, (typeMap.get(type) || 0) + 1)
    }
  }

  const typeLabels: Record<string, string> = {
    'single': '单选题',
    'multi': '多选题',
    'judge': '判断题',
    'blank': '填空题',
    'qa': '问答题'
  }

  for (const [type, count] of typeMap) {
    types.push({
      value: type,
      label: typeLabels[type] || type,
      count
    })
  }

  return types
})

// 筛选后的错题ID：题型筛选 → 顽固筛选 → 按错次降序（同次数保持原序）
const filteredWrongIds = computed(() => {
  let ids = wrongIds.value
  if (selectedType.value !== 'all') {
    ids = ids.filter(id => {
      const q = allQuestions.value.find(q => q.id === id)
      return q && classifyQuestionType(q) === selectedType.value
    })
  }
  if (stubbornOnly.value) {
    ids = ids.filter(id => (totalWrongMap.value.get(id) || 0) >= STUBBORN_MIN)
  }
  const kw = kwNorm.value
  if (kw) ids = ids.filter(id => {
    const q = allQuestions.value.find(q => q.id === id)
    return q && String(q.stem || '').toLowerCase().includes(kw)
  })
  return sortByWrongCountDesc(ids, id => totalWrongMap.value.get(id) || 0)
})

// 筛选把列表清空时的提示要区分「本来就没错题」和「筛没了」
const emptyText = computed(() => {
  if (!wrongIds.value.length) return '暂无错题，继续加油！'
  if (searchKw.value.trim()) return '没有匹配的题目'
  if (stubbornOnly.value) return `没有错 ${STUBBORN_MIN} 次以上的题`
  return '当前筛选下没有题目'
})

const filteredMasteredIds = computed(() => {
  const kw = kwNorm.value
  if (!kw) return masteredIds.value
  return masteredIds.value.filter(id => {
    const q = allQuestions.value.find(q => q.id === id)
    return q && String(q.stem || '').toLowerCase().includes(kw)
  })
})

// 掌握率
const masteryRate = computed(() => {
  const total = wrongIds.value.length + masteredIds.value.length
  return total > 0 ? Math.round((masteredIds.value.length / total) * 100) : 0
})

onMounted(async () => {
  await loadData()
})

async function loadData() {
  if (isGlobal) return loadGlobal()
  try {
    allQuestions.value = await api.listQuestions(bankId!)
    const [wrongRecs, masteredRecs, favs] = await Promise.all([
      api.listWrongRecords(bankId!),
      api.listMasteredRecords(bankId!),
      api.listFavorites(bankId!),
    ])
    wrongIds.value = wrongRecs.map((r: any) => r.question_id)
    streakMap.value = new Map(wrongRecs.map((r: any) => [r.question_id, r.correct_streak ?? 0]))
    // 累计做错次数（错题/已掌握都记录，供顽固错题徽章）
    totalWrongMap.value = new Map(wrongRecs.map((r: any) => [r.question_id, r.total_wrong ?? 0]))
    for (const m of masteredRecs) {
      if (!totalWrongMap.value.has(m.question_id)) totalWrongMap.value.set(m.question_id, m.total_wrong ?? 0)
    }
    masteredIds.value = masteredRecs.map((r: any) => r.question_id)
    favoriteIds.value = new Set(favs)
    threshold.value = await api.getWrongMasterThreshold()
  } catch (e) {
    toastError('加载错题失败：' + (e instanceof Error ? e.message : String(e)))
  }
}

// ── 聚合态（无 :bankId）───────────────────────────────────────────────
const globalTotal = computed(() => groups.value.reduce((n, g) => n + g.count, 0))
const globalMasteredTotal = computed(() => masteredGroups.value.reduce((n, g) => n + g.count, 0))
const shownGroups = computed(() => filterBankGroups(groups.value, kwNorm.value))
const shownMasteredGroups = computed(() => filterBankGroups(masteredGroups.value, kwNorm.value))

async function loadGlobal() {
  try {
    const [wrongRecs, masteredRecs, banks] = await Promise.all([
      api.listAllWrongRecords(),
      api.listAllMasteredRecords(),
      api.listPracticableBanks(),
    ])
    threshold.value = await api.getWrongMasterThreshold()
    const keys = [...new Set([...wrongRecs, ...masteredRecs].map((r: any) => String(r.bank_id ?? '')).filter(Boolean))]
    // 2027-01-02：已取消订阅的公共库不在 practicableBanks（只列本地+订阅）——但错题/收藏记录还在；
    // 用云端公共库列表补真名并标「已取消订阅」（不再显示「已不在可选列表的题库（ref）」）。
    try {
      const known = new Set(banks.map(b => String(b.key)))
      const missing = keys.filter((k: string) => !known.has(k))
      if (missing.length) {
        const { listPublicBanks } = await import('../lib/exam')
        const pubs: any[] = await listPublicBanks()
        for (const k of missing) {
          const p = pubs.find((x: any) => String(x._id) === k)
          if (p) banks.push({ key: k, name: `${String(p.name || '')}（已取消订阅）`, kind: 'unsubscribed', questionCount: Number(p.question_count) || 0, unresolved: false })
        }
      }
    } catch { /* 公共库列表取不到 → 维持原来的 unknown 降级 */ }
    // 订阅库的题在云端：按库取、限并发、单库失败只让那一组降级
    const qby = await loadQuestionsByBank(keys, (k) => api.listQuestions(resolveBankId(k)))
    // 2026-10-03：聚合视图的待重练组内也按错次降序（与单库一致；已掌握组保持原序）
    groups.value = groupRecords(wrongRecs as any[], banks, qby)
      .map(g => ({ ...g, items: sortByWrongCountDesc(g.items, it => it.totalWrong) }))
    masteredGroups.value = groupRecords(masteredRecs as any[], banks, qby)
  } catch (e) {
    toastError('加载错题失败：' + (e instanceof Error ? e.message : String(e)))
  }
}

/** 聚合态的行内操作：库号从**那一行**取，不用页面级的 bankId */
async function gMarkMastered(key: any, qid: number) {
  try {
    await api.markWrongMastered(key, qid)
    toastSuccess('已标记掌握')
    await loadGlobal()
  } catch (e: any) { toastError('标记失败：' + (e?.message || e)) }
}
async function gRemove(key: any, qid: number) {
  try {
    await api.removeWrongRecord(key, qid)
    toastSuccess('已删除该错题')
    await loadGlobal()
  } catch (e: any) { toastError('删除失败：' + (e?.message || e)) }
}
async function gRestore(key: any, qid: number) {
  try {
    await api.restoreWrongToPending(key, qid)
    toastSuccess('已放回待重练')
    await loadGlobal()
  } catch (e: any) { toastError('操作失败：' + (e?.message || e)) }
}

function start() {
  queue.value = [...filteredWrongIds.value]
  idx.value = 0
  practiceMode.value = 'pending'
  practicing.value = true
  loadCurrent()
}

// 2026-08-19：已掌握重练——把已掌握的题作为队列重新练习（答错自动移回错题本）
function startMastered() {
  queue.value = [...masteredIds.value]
  idx.value = 0
  practiceMode.value = 'mastered'
  practicing.value = true
  loadCurrent()
}

// 点击列表中的某道题，直接跳到该题练习
function jumpToQuestion(questionId: number) {
  // 2026-09-15 修复(P2-20)：与 start() 同口径用筛选后的队列——原用未筛选的 wrongIds，
  // 点列表项会从未筛选队列开始，与统计数字、重练按钮互相矛盾
  queue.value = [...filteredWrongIds.value]
  const pos = queue.value.indexOf(questionId)
  if (pos >= 0) {
    idx.value = pos
    practiceMode.value = 'pending'
    practicing.value = true
    loadCurrent()
  }
}

// 点击已掌握列表中的某道题，直接重做该题
function jumpToMastered(questionId: number) {
  queue.value = [...masteredIds.value]
  const pos = queue.value.indexOf(questionId)
  if (pos >= 0) {
    idx.value = pos
    practiceMode.value = 'mastered'
    practicing.value = true
    loadCurrent()
  }
}

function exitPractice() {
  practicing.value = false
  current.value = null
  practiceMode.value = 'pending'
}

function loadCurrent() {
  // 凡经本函数装载（start/startMastered/jump* 命中/next）都会消费掉「当前项已移除」标志。
  // ⚠️ 复审 MF-6：上一版写成「任何重新装载」，不准确——不走 loadCurrent 的两条路径
  //    （`jumpTo*` 在队列里找不到该题时提前 return、`exitPractice` 直接退出练习）**不会**清它。
  //    无害的理由：这两条路径要么整个会话已结束、要么下一次装载仍会经过本函数清掉；
  //    复审的 13 条序列夹具（末项/空队列/jump/重开/竞态 + 2000 组随机序列）未复现出问题。
  currentRemovedFromQueue = false
  while (idx.value < queue.value.length) {
    const id = queue.value[idx.value]
    const q = allQuestions.value.find(q => q.id === id)
    if (q) {
      current.value = q
      return
    }
    idx.value++
  }
  current.value = null
  practicing.value = false
  toastInfo('题目数据异常或已删除，已退出练习模式')
}

async function next() {
  if (currentRemovedFromQueue) {
    // 当前项刚被移出队列，后面的题已前移补位，idx 不再 ++（P1-35）
    if (idx.value < queue.value.length) { loadCurrent(); return }
    // 移除的恰是末题：队列已走完，按完成收尾
    currentRemovedFromQueue = false
    practicing.value = false
    await loadData()
    return
  }
  if (idx.value < queue.value.length - 1) { idx.value++; loadCurrent() }
  else {
    practicing.value = false
    await loadData()
  }
}

async function onAnswered(payload: { correct: boolean; answer: string; duration_ms: number | null }) {
  if (current.value) {
    const qid = current.value.id
    try {
      const res = await api.recordPractice({ bank_id: bankId!, question_id: qid, user_answer: payload.answer, is_correct: payload.correct, duration_ms: payload.duration_ms })
      // 连续答对达到阈值 → 自动移入「已掌握」
      if (res?.autoMastered) {
        toastSuccess(`🎉 连续答对 ${res.streak} 次，已自动移入「已掌握」`)
        await loadData()
      } else if (res?.streak) {
        // 更新本地连对计数展示（不重载列表，避免打断练习视图）
        streakMap.value = new Map(streakMap.value).set(qid, res.streak)
      }
      // 2026-08-19：已掌握重练答错 → 自动移回错题本（markWrong 内部已处理），从当前队列移除并刷新
      // 当前题保持展示解析不打断；2026-09-15 修复(P1-35)：原注释称「用户点下一题时队列已不含该题，
      // 自然跳过」——实际 idx++ 跳过的是前移补位的邻居题，改用「当前项已移除」标志让 next() 正确落在下一题
      if (!payload.correct && practiceMode.value === 'mastered') {
        toastSuccess('答错了，该题已移回错题本「待重练」')
        queue.value = queue.value.filter(id => id !== qid)
        currentRemovedFromQueue = true
        await loadData()
      }
    } catch (e) {
      console.error('记录练习失败：', e)
    }
  }
}

async function onToggleFavorite() {
  if (!current.value) return
  try {
    const nowFav = await api.toggleFavorite(bankId!, current.value.id)
    const next = new Set(favoriteIds.value)
    if (nowFav) next.add(current.value.id)
    else next.delete(current.value.id)
    favoriteIds.value = next
  } catch (e) {
    console.error('切换收藏失败：', e)
  }
}

async function markMastered(questionId: number) {
  try {
    await api.markWrongMastered(bankId!, questionId)
    await loadData()
    // 自动跳下一题
    if (practicing.value) {
      await next()
    }
  } catch (e) {
    toastError('标记失败：' + (e instanceof Error ? e.message : String(e)))
  }
}

async function restoreToPending(questionId: number) {
  // BUG-011 修复：改用独立的 restore_wrong_to_pending 命令
  // 旧实现通过 recordPractice(is_correct=false) 实现，会写入 practice_records 表污染统计
  try {
    await api.restoreWrongToPending(bankId!, questionId)
    await loadData()
  } catch (e) {
    toastError('放回失败：' + (e instanceof Error ? e.message : String(e)))
  }
}

// 2026-08-16：从错题本直接删除记录（彻底移除，不标记掌握）
async function removeWrong(questionId: number) {
  if (!confirm('确定删除这条错题记录吗？（仅删除记录，不影响题目本身）')) return
  try {
    await api.removeWrongRecord(bankId!, questionId)
    await loadData()
  } catch (e) {
    toastError('删除失败：' + (e instanceof Error ? e.message : String(e)))
  }
}
// 2026-08-16：从已掌握表直接删除记录
async function removeMastered(questionId: number) {
  if (!confirm('确定删除这条已掌握记录吗？（仅删除记录，不影响题目本身）')) return
  try {
    await api.removeMasteredRecord(bankId!, questionId)
    await loadData()
  } catch (e) {
    toastError('删除失败：' + (e instanceof Error ? e.message : String(e)))
  }
}

function getQuestionPreview(id: number): string {
  const q = allQuestions.value.find(q => q.id === id)
  if (!q) return `#${id}`
  return q.stem.length > 50 ? q.stem.slice(0, 50) + '...' : q.stem
}
</script>

<style scoped>
.wrong { max-width: 800px; }
/* 聚合态（无 :bankId）：按库分组 */
.bank-group { margin-bottom: 22px; }
.group-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin: 0 0 8px; font-size: 15px; }
.group-name { font-weight: 600; }
.group-count { color: var(--color-text-secondary, #888); font-weight: 400; font-size: 13px; margin-left: 6px; }
.group-link { font-size: 12px; color: var(--color-primary, #42b883); text-decoration: none; white-space: nowrap; }
.group-link:hover { text-decoration: underline; }
.tabs { display: flex; gap: 4px; margin-bottom: 16px; border-bottom: 1px solid var(--color-border); }
.tabs button { background: none; border: none; padding: 8px 16px; cursor: pointer; color: var(--color-text-secondary); border-bottom: 2px solid transparent; }
.tabs button.active { color: var(--color-primary); border-bottom-color: var(--color-primary); }
.list-search { margin: 10px 0 14px; }
.list-search input { width: 100%; max-width: 360px; padding: 7px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-card); color: var(--color-text); font-size: 14px; box-sizing: border-box; }

/* 错题分类筛选 */
.wrong-filter { margin-bottom: 20px; }
.filter-label { font-size: 14px; color: var(--color-text-secondary); margin-bottom: 8px; }
.filter-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.filter-tags button { padding: 6px 12px; border: 1px solid var(--color-border); border-radius: var(--radius-md); background: var(--color-card); color: var(--color-text-secondary); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.filter-tags button:hover { border-color: var(--color-primary); color: var(--color-primary); }
.filter-tags button.active { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
/* 2026-10-03：只看顽固（按钮样式复用 .filter-tags button） */
.stubborn-row { margin-top: 8px; }

/* 错题统计 */
.wrong-stats { display: flex; gap: 24px; margin-bottom: 20px; padding: 16px; background: var(--color-card); border: 1px solid var(--color-border-light); border-radius: var(--radius-lg); }
.stat-item { display: flex; flex-direction: column; align-items: center; }
.stat-value { font-size: 24px; font-weight: 600; color: var(--color-primary); }
.stat-label { font-size: 12px; color: var(--color-text-secondary); margin-top: 4px; }

.actions-bar { margin-bottom: 16px; }
.empty { text-align: center; padding: 48px; color: var(--color-text-tertiary); }
.hint { color: var(--color-text-tertiary); font-size: 13px; padding: 16px 0; }
button { padding: 8px 16px; border: 1px solid var(--color-border); border-radius: var(--radius-md); cursor: pointer; background: var(--color-card); color: var(--color-text); }
button:hover { background: var(--color-border-light); }
.quick-actions { margin-top: 12px; }
.master-btn { background: var(--color-success-light); border-color: var(--color-success); color: var(--color-success); padding: 6px 14px; border-radius: var(--radius-md); cursor: pointer; }
.master-btn:hover { background: var(--color-success); color: #fff; }
.mastered-list { list-style: none; padding: 0; }
.mastered-item { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 12px; border: 1px solid var(--color-border-light); border-radius: var(--radius-md); margin-bottom: 8px; background: var(--color-card); cursor: pointer; transition: border-color 0.15s, background 0.15s; }
.mastered-item:hover { border-color: var(--color-primary); background: var(--color-primary-light); }
.mastered-item > span { flex: 1; font-size: 14px; color: var(--color-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.restore-btn { background: var(--color-warning-light); border-color: var(--color-warning); color: var(--color-warning); padding: 4px 10px; font-size: 12px; }
.restore-btn:hover { background: var(--color-warning); color: #fff; }
/* 错题列表 */
.wrong-list { list-style: none; padding: 0; margin: 0; }
.wrong-item { display: flex; align-items: center; gap: 12px; padding: 12px 16px; border: 1px solid var(--color-border-light); border-radius: var(--radius-md); margin-bottom: 8px; background: var(--color-card); cursor: pointer; transition: border-color 0.15s, background 0.15s; }
.wrong-item:hover { border-color: var(--color-primary); background: var(--color-primary-light); }
.wrong-item.active { border-color: var(--color-primary); background: var(--color-primary-light); }
.item-index { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; border-radius: 50%; background: var(--color-danger-light); color: var(--color-danger); font-size: 13px; font-weight: 600; flex-shrink: 0; }
.item-preview { flex: 1; font-size: 14px; color: var(--color-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* 2026-08-19：连续答对计数徽标 */
.streak-tag { padding: 2px 8px; border-radius: 10px; background: var(--color-success-light); color: var(--color-success-deep); font-size: 11px; font-weight: 600; white-space: nowrap; flex-shrink: 0; }
.wrong-count-tag { padding: 2px 8px; border-radius: 10px; background: var(--color-warning-bg, #fff8e1); color: var(--color-warning-text, #8a6d1a); font-size: 11px; font-weight: 600; white-space: nowrap; flex-shrink: 0; }
.wrong-count-tag.stubborn { background: var(--color-danger-light); color: var(--color-danger); border: 1px solid var(--color-danger); }
.streak-tag.near { background: var(--color-warning-bg); color: var(--color-warning-text); }
.quick-master-btn { padding: 4px 10px; border: 1px solid var(--color-success); border-radius: var(--radius-sm); background: var(--color-success-light); color: var(--color-success); cursor: pointer; font-size: 12px; white-space: nowrap; flex-shrink: 0; opacity: 0; transition: opacity 0.15s; }
.wrong-item:hover .quick-master-btn, .wrong-item.active .quick-master-btn { opacity: 1; }
.quick-master-btn:hover { background: var(--color-success); color: #fff; }
/* 2026-08-16：删除记录按钮（错题/已掌握列表） */
.quick-del-btn { padding: 4px 8px; border: 1px solid var(--color-border); border-radius: var(--radius-sm); background: var(--color-card); color: var(--color-text-tertiary); cursor: pointer; font-size: 12px; white-space: nowrap; flex-shrink: 0; opacity: 0; transition: opacity 0.15s; }
.wrong-item:hover .quick-del-btn, .wrong-item.active .quick-del-btn { opacity: 1; }
.quick-del-btn:hover { background: var(--color-danger-light); border-color: var(--color-danger); color: var(--color-danger); }
.mastered-list .quick-del-btn { opacity: 1; }

/* 移动端适配 */
@media (max-width: 768px) {
  .tabs { overflow-x: auto; }
  .wrong-item { padding: 10px 12px; gap: 8px; }
  .quick-master-btn { opacity: 1; }
  .quick-del-btn { opacity: 1; }
}
</style>
