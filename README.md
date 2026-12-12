# 黄砖路尽头 · 绿野仙踪

适合亲子共玩的中文 3D 探险游戏。七关从风起小屋开始，沿黄砖路结识伙伴，最后用银鞋回家。

[匿名试玩本分支版本](https://oz-yellow-brick-adventure.lqtsing.chatgpt.site) · [本分支迭代与验证记录](迭代记录.md)

## 首发版七关有声回放

[下载分章节回放页](https://github.com/luoqing/oz-yellow-brick-road/releases/download/seven-chapters-v1/oz-replay.html) · [完整试玩（14:11）](https://github.com/luoqing/oz-yellow-brick-road/releases/download/seven-chapters-v1/oz-playthrough.mp4) · [宣传片《一起跳》（47.5 秒）](https://github.com/luoqing/oz-yellow-brick-road/releases/download/seven-chapters-v1/oz-trailer.mp4)

下载 HTML 后用浏览器打开，点插画跳转章节。也可以下载完整试玩，在回放页选择本地录像。仓库内的回放入口为 `replay/index.html`。这份录像保留了首发版的游戏画面。

## 本地运行

仓库包含已构建的游戏和配音。安装 Python 3 后，在项目根目录运行以下命令。

```sh
python3 -m http.server 8827 --bind 127.0.0.1
```

打开 http://127.0.0.1:8827/ 。可用方向键或点击「带我去下一步」移动，抵达后按 E 或点互动按钮。右上角菜单可选慢走、正常或快走，选择会保存在本机。

## 修改与验证

使用 Node.js 22 或更高版本、npm 和 Python 3。

```sh
npm ci
npm test
npm run build
npm start
```

- 修改三维场景请从 `src/world.js` 及其依赖模块入手。执行构建后，将生成的 `world.js` 一并提交。
- 剧情和任务在 `story.js`，交互与界面在 `book.js` 和 `book.css`。
- 音频播放在 `audio.js`，已生成的对白在 `assets/voice/`。播放时从实际解码的音频计算嘴巴开合程度。增删台词或更换说话人后，运行 `python3 src/voice/build_mouth_envelopes.py` 更新 `voice-mouth.js` 中的角色对应表。请勿提交 API 密钥。
- 执行 `npm run offline` 会在仓库上一级写入或替换 `黄砖路尽头.html`。
- 素材和依赖署名见 `src/SCENERY-CREDITS.txt` 与 `src/THREE-LICENSE.txt`。

此仓库维护可运行游戏及开发源码。发布版本独立维护，提交不会自动修改线上站点。测试录像与宣传片在项目外层单独归档。

本分支的九位角色和旁白合计使用 98 段 Seed Audio 台词。操作引导的 42 段沿用旧版。`src/voice/lines.json` 中的 Edge 音色是旧版生成配置，无法复现现有的 Seed Audio 音色，重新合成时请单独指定输出目录。
