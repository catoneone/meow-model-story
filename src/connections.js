// A seeded cast. Names, résumés and introductions are fixed for the whole playthrough.
export function drawCircle(seed, setting) {
  let state = seed >>> 0
  const next = (n) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  const choose = (a) => a[next(a.length)]
  const shuffle = (list) => {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
      const j = next(i + 1)
      ;[a[j], a[i]] = [a[i], a[j]]
    }
    return a
  }
  const schools =
    setting?.schools ??
    '西湖理工 南塘大学 江城邮电 北辰大学 东海财经 海盐科技大学 钱江大学 南山理工 青禾美院 云岭大学 岭南信息学院 滨海交大'.split(
      ' ',
    )
  const alumni =
    setting?.alumni ??
    '星河搜索 无限字节 拼到家 云里雾里云 深度求索社 万象互联 快一秒 橙子工场 蓝鲸金融 鹿鸣地图 南城游戏 碳基机器人'.split(
      ' ',
    )
  const titles = [
    ['评测研究员', '预训练研究员', '算法工程师', '后训练研究员'],
    ['用户研究员', '售前工程师', '产品经理', '交付经理'],
    ['集群工程师', '推理工程师', '算子工程师', '平台工程师'],
  ]
  // name, atlas, current firm, field, school, previous employer, work years, role
  const cast = [
    ['我', 8, 0, 1, 0, 0, 7, '创始人'],
    ['林澈', 1, 0, 0, 0, 1, 6, '首席研究员'],
    ['许晴', 0, 0, 1, 1, 2, 6, '产品经理'],
    ['陈川', 2, 0, 2, 2, 3, 11, '集群工程师'],
    ['方夏', 4, 1, 0, 3, 4, 12, '首席科学家'],
    ['姜宁', 7, 1, 0, 0, 1, 3, '算法研究员'],
    ['杜晓', 10, 1, 2, 2, 4, 6, '训练工程师'],
    ['秦朗', 3, 2, 1, 4, 5, 10, '商务负责人'],
    ['唐悦', 9, 2, 1, 1, 2, 3, '产品经理'],
    ['周乐', 5, 2, 2, 5, 6, 4, '推理工程师'],
  ]
  if (setting) {
    cast[0][3] = setting.founderField ?? 1
    cast[0][4] = setting.founderSchool ?? 0
    cast[0][5] = setting.founderLast ?? 0
    cast.push(...setting.extra)
  }
  const used = new Set(cast.map((x) => x[0]))
  const given =
    '之遥 思源 云杉 青和 亦宁 行舟 知意 一帆 彦清 子墨 言 予安 初阳 舒晴 维佳 晓海 时雨 书语 泽 林 牧白 秋 桐 晓 可 游 澜 清和 景行 飞白 夏 天乐 桥 遥 景明 禾 羽 诺 默 宁 乐 安 晨 翔 夕 川 澄 凌'.split(
      ' ',
    )
  while (cast.length < (setting?.size ?? 192)) {
    const name =
      choose(
        '李陈张刘王杨马钱孙吴何许姜丁林徐谢陆赵宋周邓陶胡梁郑方唐姚沈苏金秦虞高冯杜田罗萧温程江顾夏柳白',
      ) + choose(given)
    if (used.has(name)) continue
    used.add(name)
    const field = next(3),
      years = 1 + next(15)
    const role =
      years >= 10 && next(3) === 0 ? ['研究主管', '产品总监', '技术总监'][field] : choose(titles[field])
    cast.push([
      name,
      choose([6, 9, 10, 11, 12, 13, 14, 15, 16, 17]),
      1 + next(4),
      field,
      next(schools.length),
      next(alumni.length),
      years,
      role,
    ])
  }
  const people = cast.map(([name, face, firm, field, school, last, years, role], id) => ({
    id,
    name,
    face,
    firm,
    field,
    school: schools[school],
    last: alumni[last],
    years,
    role,
    links: [],
  }))
  function connect(a, b, kind, via) {
    if (a === b || people[a].links.some((e) => e.id === b)) return false
    people[a].links.push({ id: b, kind, via, student: kind === 2 })
    people[b].links.push({ id: a, kind, via, student: false })
    return true
  }
  const classmate = people.find((p) => p.id !== 0 && p.school === people[0].school)
  if (classmate) connect(0, classmate.id, 0, people[0].school)
  if (people[0].last === people[4].last) connect(0, 4, 1, people[0].last)
  else connect(0, 4, 3, '校际读书会')
  connect(4, 5, 2, '联合培养')
  connect(4, 6, 1, alumni[4])
  connect(1, 5, 1, alumni[1])
  connect(7, 8, 2, '产品带教')
  connect(3, 6, 0, schools[2])
  connect(2, 8, 1, alumni[2])
  connect(2, 7, 3, '产品分享会')
  // Keep one connected social world via a circuit of open-source meetups.
  const attend = shuffle(people.map((p) => p.id))
  attend.forEach((a, i) =>
    connect(a, attend[(i + 1) % attend.length], 3, choose(['开源周末', '夜跑团', '读论文小组', '黑客松'])),
  )
  for (const [type, key] of ['school', 'last'].entries()) {
    for (const group of new Set(people.map((p) => p[key]))) {
      const ids = shuffle(people.filter((p) => p[key] === group).map((p) => p.id))
      ids.forEach((a, i) => connect(a, ids[(i + 1) % ids.length], type, group))
    }
  }
  for (const p of people) {
    if (p.years > 5 || p.links.some((e) => e.kind === 2 && !e.student)) continue
    const canMentor = people.filter(
      (q) => q.field === p.field && q.years >= p.years + 6 && q.links.filter((e) => e.student).length < 2,
    )
    const close = canMentor.filter((q) => q.last === p.last || q.firm === p.firm)
    for (const q of shuffle(close.length ? close : canMentor)) {
      if (connect(q.id, p.id, 2, ['论文带教', '产品带教', '项目带教'][p.field])) break
    }
  }
  // A central person and all their neighbours share a screen. Colour the square of
  // the graph so they have distinct portraits, also preferring variety in the directory.
  const choices = [6, 11, 12, 13, 14, 15, 16, 17, ...Array.from({ length: 16 }, (_, i) => 18 + i)]
  const pool = people.slice(10)
  const neighbours = people.map(
    (p) => new Set(p.links.flatMap((e) => [e.id, ...people[e.id].links.map((l) => l.id)])),
  )
  const taken = people.map(() => new Set())
  const pages = new Map()
  while (pool.length) {
    const score = (p) => taken[p.id].size * 100 + neighbours[p.id].size
    const p = pool.reduce((a, b) => (score(a) >= score(b) ? a : b))
    pool.splice(pool.indexOf(p), 1)
    const page = Math.floor(p.id / 10)
    if (!pages.has(page)) pages.set(page, new Set())
    const available = choices.filter((i) => !taken[p.id].has(i))
    const fresh = available.filter((i) => !pages.get(page).has(i))
    p.face = choose(fresh.length ? fresh : available.length ? available : choices)
    pages.get(page).add(p.face)
    for (const id of neighbours[p.id]) taken[id].add(p.face)
  }
  return people
}
