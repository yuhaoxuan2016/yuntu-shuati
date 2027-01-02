// 首页「每日一诗」数据源（公共领域古典诗词，均为前代名家作品，无版权问题）
// 主题筛选：专注「劝学 / 惜时 / 坚韧 / 进取 / 悟理」，呼应「激励做题与学习」
// 用法：import { poemOfTheDay, todayLabel } from '../lib/poems'
// 本文件两端**逐字节相同**（改一端必须同步另一端），同 duration.ts 的约定。
export interface Poem {
  title: string
  author: string
  dynasty: string
  content: string // 以 \n 分行
}

export const poems: Poem[] = [
  { title: '劝学', author: '颜真卿', dynasty: '唐', content: '三更灯火五更鸡，正是男儿读书时。\n黑发不知勤学早，白首方悔读书迟。' },
  { title: '偶成', author: '朱熹', dynasty: '宋', content: '少年易老学难成，一寸光阴不可轻。\n未觉池塘春草梦，阶前梧叶已秋声。' },
  { title: '冬夜读书示子聿', author: '陆游', dynasty: '宋', content: '古人学问无遗力，少壮工夫老始成。\n纸上得来终觉浅，绝知此事要躬行。' },
  { title: '观书有感', author: '朱熹', dynasty: '宋', content: '半亩方塘一鉴开，天光云影共徘徊。\n问渠那得清如许？为有源头活水来。' },
  { title: '杂诗', author: '陶渊明', dynasty: '晋', content: '盛年不重来，一日难再晨。\n及时当勉励，岁月不待人。' },
  { title: '长歌行', author: '汉乐府', dynasty: '汉', content: '百川东到海，何时复西归？\n少壮不努力，老大徒伤悲。' },
  { title: '金缕衣', author: '杜秋娘', dynasty: '唐', content: '劝君莫惜金缕衣，劝君惜取少年时。\n花开堪折直须折，莫待无花空折枝。' },
  { title: '书院', author: '刘过', dynasty: '宋', content: '力学如力耕，勤惰尔自知。\n但使书种多，会有岁稔时。' },
  { title: '登鹳雀楼', author: '王之涣', dynasty: '唐', content: '白日依山尽，黄河入海流。\n欲穷千里目，更上一层楼。' },
  { title: '题西林壁', author: '苏轼', dynasty: '宋', content: '横看成岭侧成峰，远近高低各不同。\n不识庐山真面目，只缘身在此山中。' },
  { title: '赋得古原草送别', author: '白居易', dynasty: '唐', content: '离离原上草，一岁一枯荣。\n野火烧不尽，春风吹又生。' },
  { title: '竹石', author: '郑燮', dynasty: '清', content: '咬定青山不放松，立根原在破岩中。\n千磨万击还坚劲，任尔东西南北风。' },
  { title: '石灰吟', author: '于谦', dynasty: '明', content: '千锤万凿出深山，烈火焚烧若等闲。\n粉骨碎身浑不怕，要留清白在人间。' },
  { title: '乐游原', author: '李商隐', dynasty: '唐', content: '向晚意不适，驱车登古原。\n夕阳无限好，只是近黄昏。' },
  { title: '悯农', author: '李绅', dynasty: '唐', content: '锄禾日当午，汗滴禾下土。\n谁知盘中餐，粒粒皆辛苦。' },
  { title: '春日', author: '朱熹', dynasty: '宋', content: '胜日寻芳泗水滨，无边光景一时新。\n等闲识得东风面，万紫千红总是春。' },
  { title: '劝学', author: '孟郊', dynasty: '唐', content: '击石乃有火，不击元无烟。\n人学始知道，不学非自然。\n万事须己运，他得非我贤。\n青春须早为，岂能长少年。' },
  { title: '明日歌（节选）', author: '钱福', dynasty: '明', content: '明日复明日，明日何其多。\n我生待明日，万事成蹉跎。' },
  { title: '今日歌（节选）', author: '文嘉', dynasty: '明', content: '今日复今日，今日何其少！\n今日又不为，此事何时了？' },
  { title: '龟虽寿（节选）', author: '曹操', dynasty: '汉', content: '老骥伏枥，志在千里。\n烈士暮年，壮心不已。' },
  { title: '行路难（节选）', author: '李白', dynasty: '唐', content: '长风破浪会有时，直挂云帆济沧海。' },
  { title: '上李邕（节选）', author: '李白', dynasty: '唐', content: '大鹏一日同风起，扶摇直上九万里。' },
  { title: '望岳（节选）', author: '杜甫', dynasty: '唐', content: '会当凌绝顶，一览众山小。' },
  { title: '登飞来峰', author: '王安石', dynasty: '宋', content: '飞来山上千寻塔，闻说鸡鸣见日升。\n不畏浮云遮望眼，自缘身在最高层。' },
  { title: '游山西村（节选）', author: '陆游', dynasty: '宋', content: '山重水复疑无路，柳暗花明又一村。' },
  { title: '过零丁洋（节选）', author: '文天祥', dynasty: '宋', content: '人生自古谁无死？留取丹心照汗青。' },
  { title: '己亥杂诗（节选）', author: '龚自珍', dynasty: '清', content: '落红不是无情物，化作春泥更护花。' },
  { title: '酬乐天扬州初逢席上见赠（节选）', author: '刘禹锡', dynasty: '唐', content: '沉舟侧畔千帆过，病树前头万木春。' },
  { title: '浪淘沙九首·其八（节选）', author: '刘禹锡', dynasty: '唐', content: '千淘万漉虽辛苦，吹尽狂沙始到金。' },
  { title: '秋词', author: '刘禹锡', dynasty: '唐', content: '自古逢秋悲寂寥，我言秋日胜春朝。\n晴空一鹤排云上，便引诗情到碧霄。' },
  { title: '墨梅', author: '王冕', dynasty: '元', content: '我家洗砚池头树，朵朵花开淡墨痕。\n不要人夸好颜色，只留清气满乾坤。' },
  { title: '寒菊', author: '郑思肖', dynasty: '宋', content: '花开不并百花丛，独立疏篱趣未穷。\n宁可枝头抱香死，何曾吹落北风中。' },
  { title: '白鹿洞二首·其一', author: '王贞白', dynasty: '唐', content: '读书不觉已春深，一寸光阴一寸金。\n不是道人来引笑，周情孔思正追寻。' },
  { title: '观书', author: '于谦', dynasty: '明', content: '书卷多情似故人，晨昏忧乐每相亲。\n眼前直下三千字，胸次全无一点尘。' },
  { title: '和董传留别（节选）', author: '苏轼', dynasty: '宋', content: '粗缯大布裹生涯，腹有诗书气自华。' },
  { title: '雪梅', author: '卢梅坡', dynasty: '宋', content: '梅雪争春未肯降，骚人阁笔费评章。\n梅须逊雪三分白，雪却输梅一段香。' },
  { title: '观书有感·其二', author: '朱熹', dynasty: '宋', content: '昨夜江边春水生，艨艟巨舰一毛轻。\n向来枉费推移力，此日中流自在行。' },
  { title: '小松', author: '杜荀鹤', dynasty: '唐', content: '自小刺头深草里，而今渐觉出蓬蒿。\n时人不识凌云木，直待凌云始道高。' },
  { title: '题弟侄书堂（节选）', author: '杜荀鹤', dynasty: '唐', content: '窗竹影摇书案上，野泉声入砚池中。\n少年辛苦终身事，莫向光阴惰寸功。' },
  { title: '满江红·怒发冲冠（节选）', author: '岳飞', dynasty: '宋', content: '莫等闲，白了少年头，空悲切。' },
]

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

// 今日中文日期标签：2026年8月10日 星期一
export function todayLabel(): string {
  const d = new Date()
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 星期${WEEK[d.getDay()]}`
}

// 每日一诗：按本地日期确定性取一首（当天稳定，次日换一首，轮转遍历）
export function poemOfTheDay(): Poem {
  const d = new Date()
  const dayIdx = Math.floor(
    (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 86400000,
  )
  return poems[((dayIdx % poems.length) + poems.length) % poems.length]
}
