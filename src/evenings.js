// Characters are selected from this run's actual graph. Decisions change later dialogue and play.
export function tonight(s) {
  const cast = s.roster
  const names = (ids) => ids.map((id) => cast[id].name).join('、')
  const via = (id, n, filter) =>
    cast[id].bond < 65
      ? []
      : cast[id].links
          .filter((e) => filter(e) && !s.friends.has(e.id))
          .slice(0, n)
          .map((e) => e.id)
  const newFaces = via(4, 3, (e) => e.kind === 0 || e.kind === 3)
  const staff = via(4, 2, (e) => e.kind === 1 || e.student)
  const guest = s.flags.guest ?? newFaces[0] ?? 4
  const contact = (arr, caption, thanks) =>
    arr.length
      ? { caption, gain: '结识 ' + names(arr), friends: arr, thanks }
      : { caption, gain: '模型部研发 +5%', field: 0, thanks: '老朋友都在。大家约定，每月一起复现一篇论文。' }
  const trust = s.flags.trust
  const party = s.flags.share
  const book = [
    ['湖滨夜宵', '四十七人的小群', '散场以后', '退群申请'],
    ['周五茶话会', '谁改了榜单', '审稿人二号', '把名字写上'],
    ['橘子的工牌', '不速之客', '三点的电话', '准时下班'],
  ]
  const list = [
    {
      id: 4,
      scene: '湖滨面摊',
      art: 'noodles',
      line: '就咱俩，吃碗面。群里那四十七个人是来借卡的。',
      text: '方夏把手机翻过来。你那条「招人，暂时只有四张卡」已经有了四十六个回复。最后一个问，猫算不算联合创始人。',
      options: [
        {
          ...contact(newFaces, '把隔壁桌也喊上', '老板搬来三张凳子。吃到散场，大家总算记住了彼此的名字。'),
          flag: 'share',
        },
        {
          caption: '手机扣下，陪方夏吃完',
          gain: '体力 +10',
          hp: 10,
          thanks: '面没凉。方夏讲起刚毕业那年，自己也只有一张借来的卡。',
        },
      ],
    },
    {
      id: party ? guest : 4,
      scene: '湖滨面摊',
      art: 'noodles',
      line: party ? '上次加的那个群，群主把自己踢了。' : '上次没说完。我的学生，想做点自己的东西。',
      text: party
        ? cast[guest].name + '递来一份联名文档。标题是《免费算力共享公约》，文档权限为「仅群主可见」。'
        : '方夏拿出姜宁做的小工具。输入显卡数量，能算出这次实验赶不赶得上毕业答辩。',
      options: [
        {
          ...contact(staff, '约原班人马见个面', '老搭档加上了好友。方夏说，别上来就发招聘链接。'),
          flag: 'crew',
        },
        {
          caption: '一起改调度脚本',
          gain: 'Infra 研发 +5%',
          field: 2,
          thanks: '卡没变多，空转的时间少了。连橘子也不用再挤着机柜取暖。',
        },
      ],
    },
    {
      id: 5,
      scene: '湖滨面摊',
      art: 'noodles',
      line: s.flags.crew
        ? '大家想跟方老师，但我的项目能自己署名吗？'
        : '我打算退掉八个群，开一个真正的小组。',
      text: '姜宁给你看群公告。原计划只招四个人，目前光联合创始人就有五个。有人终于问了一句，谁来写代码？',
      options: [
        {
          caption: '给年轻人独立署名',
          gain: '模型部研发 +5%',
          field: 0,
          flag: 'credit',
          thanks: '姜宁建了新仓库。第一条提交写着「谢谢方老师这次没代我提交」。',
        },
        {
          caption: '找客户出一道真题',
          gain: '产品部研发 +5%',
          field: 1,
          thanks: '客户发来三百条历史工单。最常见的诉求是「转人工」。',
        },
      ],
    },
    {
      id: 1,
      scene: '办公室茶水间',
      art: 'office',
      line: '我把测试题改了个标点，冠军就没了。',
      text: '茶水间只剩下你和林澈。明早的海报都印好了，测试集却混进了训练集。林澈把笔记本转向你。',
      options: [
        {
          caption: '今晚撤榜，公开重测',
          gain: '模型部研发 +5%',
          field: 0,
          flag: 'trust',
          thanks: '团队把重叠检查放进了每次发版。林澈把那张海报贴在了碎纸机上。',
        },
        {
          caption: '保留海报，先跑客户演示',
          gain: '声望 +2',
          stash: 1,
          amount: 2,
          thanks: '展位前排起了长队。群里多了一条未读消息，来自「审稿人二号」。',
        },
      ],
    },
    {
      id: 4,
      scene: '湖滨面摊',
      art: 'noodles',
      line: trust ? '你的勘误比论文传得还快。' : '你猜，审稿人二号是谁？',
      text: trust
        ? '做盲测的同学带了整套新题过来。方夏说，大家愿意和一个敢撤榜的团队合作。'
        : '方夏把复现结果摊在桌上。两家客户都要求解释。先前靠海报签下的两家会在本月离开。',
      penalty: trust ? 0 : 2,
      options: [
        {
          caption: '请她做独立评测',
          gain: '研究积累 +2',
          stash: 0,
          amount: 2,
          thanks: '她还拉来了两位审稿人。你第一次希望他们多挑点错。',
        },
        {
          caption: '关掉电脑，走回家',
          gain: '体力 +12',
          hp: 12,
          thanks: '西湖边的风很凉。这次从头聊到尾，没人打开排行榜。',
        },
      ],
    },
    {
      id: 5,
      scene: '开源分享会',
      art: 'hz-lab',
      line: s.flags.credit ? '这次，我想把大家的名字都写上。' : '论文作者栏里混进了一个共享账号。',
      text: '榜单风波过后，大家在补贡献记录。最后十六次提交的作者都是「公用电脑，禁止关机」。',
      options: [
        {
          caption: '补全每个人的贡献',
          gain: '研究积累 +3',
          stash: 0,
          amount: 3,
          thanks: '第一个来认领的人正是修掉评分器错误的实习生。',
        },
        {
          caption: '把提交记录自动化',
          gain: 'Infra 研发 +5%',
          field: 2,
          thanks: '下一份报告里，作者终于从「管理员」变成了人名。',
        },
      ],
    },
    {
      id: 2,
      scene: '办公室窗台',
      art: 'office',
      line: '前台说有一位新同事，四只脚，没戴工牌。',
      text: '猫在机柜旁睡了一下午。财务说，这个月只有它完全遵守了休息计划。',
      options: [
        {
          caption: '任命首席监督官',
          gain: '产品部研发 +5%',
          field: 1,
          flag: 'cat',
          thanks: '客户开会时终于肯开摄像头了，虽然镜头里也只有猫。',
        },
        {
          caption: '和它一起放半天假',
          gain: '体力 +15',
          hp: 15,
          thanks: '午睡醒来，世界照常运转。猫抢走了另一半毯子。',
        },
      ],
    },
    {
      id: 3,
      scene: '机房走廊',
      art: 'hz-lab',
      line: s.flags.cat ? '首席监督官又在值夜班。' : '这次打电话的是机柜。猫只是接通了它。',
      text: '陈川翻出上月的值班记录。所有人都把「有人处理」理解成了同一个人。',
      options: [
        {
          caption: '定轮班，补交接',
          gain: 'Infra 研发 +5%',
          field: 2,
          thanks: '下周的电话总算没有打进陈川家。',
        },
        {
          caption: '把空闲卡位转给备机',
          gain: 'Infra 研发 +10%',
          stash: 2,
          amount: 2,
          thanks: '备用节点开始接活，陈川也第一次敢开免打扰。',
        },
      ],
    },
    {
      id: 4,
      scene: '湖滨面摊',
      art: 'noodles',
      line: '下次约饭，把「有空」直接写进日历吧。',
      text: '这一年最熟的那张桌子还在。手机上有三条消息，两条是工作，另一条是「面好了」。',
      options: [
        { caption: '给全组放个假', gain: '体力 +18', hp: 18, thanks: '周末群里只剩一张橘子的照片。' },
        {
          caption: '让伙伴轮流主持例会',
          gain: '产品部研发 +5%',
          field: 1,
          thanks: '下一次例会，你只负责带早餐。',
        },
      ],
    },
  ]
  if (s.tales < list.length) {
    const row = book[Math.floor(s.tales / 3)]
    return { ...list[s.tales], series: row[0], titles: row.slice(1), name: row[(s.tales % 3) + 1] }
  }
  const willing = [...s.friends].filter((i) => i !== 0 && cast[i].bond >= 65 && via(i, 1, () => true).length)
  const id = willing[s.tales % willing.length] ?? 4
  const titles = ['老友带新朋', '多一副碗筷', '老板也认识']
  return {
    id,
    name: titles[s.tales % 3],
    series: '饭桌闲谈',
    titles,
    scene: '湖滨面摊',
    art: 'noodles',
    line: [
      '我能再带个朋友吗？',
      '说好两个人，怎么老板端了四碗面？',
      '今晚认识的第一个人，原来和老板是同学。',
    ][s.tales % 3],
    text: '面摊老板熟练地把两张桌子拼到一起。今晚，聊点别的。',
    options: [
      contact(
        via(id, 2, () => true),
        '多加两把椅子',
        '群里又多了新面孔。',
      ),
      { caption: '今天只叙旧', gain: '体力 +8', hp: 8, thanks: '你记起了刚开公司的那个十二月。' },
    ],
  }
}
