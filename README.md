# 大模型物语 · Meow Model Story

**简体中文** · [English](README.en.md)　｜　[**中文试玩**](https://catoneone.github.io/meow-model-story/?lang=zh) · [**Play in English**](https://catoneone.github.io/meow-model-story/?lang=en)　｜　[反馈 · Issues](https://github.com/catoneone/meow-model-story/issues)

**四人一猫，开局零张卡。** 回到 2022 年，你会怎么经营一家大模型公司？

*Four founders, one cat, zero GPUs. Run an AI startup in this pixel-art management sim. Play in English or Simplified Chinese.*

标题页和游戏设置里都能切换中英文。两种语言共用同一份本地存档，切换时会保留公司名和游戏进度。

[![杭州创业小屋实机画面，四位创始人在办公，橘猫在睡觉。点击试玩](docs/office.png)](https://catoneone.github.io/meow-model-story/?lang=zh)

2022 年 12 月，杭州或旧金山。你刚租下两张 A100，林澈就想借走一张做语料去重。两张都拿去训练，模型有机会早点交付。留一张做研发，下次训练就能多喂点代码。月底要付两张卡的租金，客户却还没签字。

《大模型物语》是一款单人模拟经营游戏。行业事件取材于公开历史，人物、公司、经营数据和模型成绩都做了游戏化处理。训练和评测在浏览器里模拟，不会真的租卡或调用付费模型。

## 这家公司听你的

- **训练与研发共用一批人和卡。** 自己定参数量、语料量和训练规模。在研发小游戏里调学习率，看看损失曲线能不能稳住。
- **榜首也有机会成本。** 跑评测要占用空闲卡时。成绩可以保密，也可以公开冲榜，争取客户询价和更好的融资报价。
- **挖来一位大牛，可能带来半个团队。** 从简历和面试里判断谁适合当负责人。把部门交出去，就能腾出时间去见投资人，或者准时下班。
- **公司和你都有自己的结局。** 你可以卖掉公司离场，也可以继续押注下一代模型。等 AI 能自己改进自己时，谁来决定它能不能上线？

## 第一个月怎么玩

点 [**在线试玩**](https://catoneone.github.io/meow-model-story/?lang=zh) → **新游戏**，选城市、创始人出身，给公司起个名字。选「不熟悉术语」，伙伴会在第一次用到术语时解释。跟着高亮提示租卡、开训、分配研发资源，再结算第一个月。

进度保存在当前浏览器和站点下。更换设备、浏览器或网址不会自动同步。设置里还有一个独立的手动存档位。

## 在本地运行

使用 Node.js 24 和 npm，在克隆后的仓库根目录执行

```sh
npm ci
npm run build
```

直接打开生成的 `index.html` 即可游玩。`npm run dev` 可以启动本地开发服务器。

要运行上图中的「喵算手记」网页版，安装依赖后执行

```sh
npm run build:web
npx --yes serve sites/meow-model-story/dist
```

打开终端显示的网址。网页版通过 HTTP 加载资源。仓库不包含预编译的发布包、个人存档或账号密钥。

海外发行版可用 `npm run build:international` 生成至 `sites/international/dist`。首次打开默认显示英文，`?lang=zh` 可直达中文。不同站点之间不会自动同步浏览器存档。

## 开发与测试

| 路径 | 内容 |
| --- | --- |
| [src/game.ts](src/game.ts) · [src/training.ts](src/training.ts) | 月度结算、算力分配和训练 |
| [src/roadmap.ts](src/roadmap.ts) · [src/research-plan.ts](src/research-plan.ts) | 动态目标和研发工期 |
| [src/world.ts](src/world.ts) · [src/stories.ts](src/stories.ts) | 人际关系、日程和剧情 |
| [src/coach.ts](src/coach.ts) · [src/lessons.ts](src/lessons.ts) | 分步引导 |
| [design/keepsake/](design/keepsake/) | 喵算手记界面和网页构建 |
| [tests/](tests/) | 经营规则测试和浏览器试玩脚本 |

`npm run check` 运行类型检查和单元测试。浏览器测试需要本机安装 Chrome。先执行 `npm run build`，再运行 `node tests/coach.mjs`。也可以把本地网页版的网址作为参数传给该脚本。运行 `node tests/language.mjs` 可检查双语入口和存档兼容性。

欢迎在 [Issues](https://github.com/catoneone/meow-model-story/issues) 分享你的创业故事或报告问题。反馈故障时请附上游戏月份、创始人出身、操作顺序和预期结果，隐去个人信息。

## 使用许可

代码采用 [MIT 许可证](LICENSE)。随附美术仅供个人在本地非商业试玩，项目名称和标志的品牌权利保留。公开发布衍生版本前请阅读[素材与品牌说明](ASSETS.md)，替换相关美术和品牌，或另行获得授权。
