# 一局江山 · 广东做牌麻将

四人好友桌和单人试炼。原生 HTML、CSS 和 JavaScript，无需构建。

## 本地运行

在仓库根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 [本机首页](http://localhost:8000/)。手机联机测试使用 HTTPS 站点，普通局域网 HTTP 地址可能缺少 Web Crypto 和 Web Locks。

## 目录与发布

| 路径 | 用途 |
| --- | --- |
| `index.html`、`style.css` | 首页入口、牌桌布局和样式 |
| `game.js` | 规则、联机、座位恢复、渲染和音效 |
| `ranks.js` | 战绩与排名 |
| `assets/` | 根版本的图片、音乐和粤语报牌 |
| `docs/` | [云榜使用说明](docs/cloud-notes.md) |
| `tests/` | 自动化测试和本地资源加载辅助代码 |
| `test/` | 独立的测试发布版，访问路径为 /test/ |
| `temp/` | 独立的 2–4 人实验版，访问路径为 /temp/ |

日常开发修改根版本。发布时将入口文件、脚本、样式和 assets 目录一起部署。两个发布子目录保留各自的资源和代码，不会自动跟随根版本。现有预览工作流监听 feature/host-failover，成功后可更新 master 的 test 目录，dev_lyt 不会触发它。

## 断线后回桌

用原设备、原浏览器和同一个站点重新打开邀请链接，或在首页按房间尾号选择「返回牌局」。座位从最近一次成功保存起保留 24 小时。正式版和测试版的记录分开。遇到重复标签提示时先关闭原标签页，或在原页面选择暂离。

要保留座位请选择「暂离」或「返回首页并保留座位」。清除浏览器数据、退出并清除、解散牌桌都会影响恢复。换浏览器或从微信内置浏览器切到系统浏览器时，仅凭昵称和房间口令不能恢复原身份。

## 回归测试

从根目录使用 Node.js 22 或更高版本。核心测试无需安装依赖。

```sh
node tests/scoring.cjs
node tests/rankcheck.cjs
node tests/league.cjs
node tests/host-failover.cjs
```

浏览器测试使用 Playwright。以下命令使用 macOS 已安装的 Chrome。

```sh
npm install --no-save --package-lock=false playwright@1.66.1
export CHROME_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for file in tests/*.cjs; do node "$file" || break; done
```

[座位恢复测试](tests/seat-recovery.cjs)模拟首次同步丢包、关闭重开和刷新，同时检查选牌是否保留牌桌节点。[后台测试](tests/background.cjs)模拟切后台和房主接管。两者都使用本地通道。正式发布前还需用真机验证切换 Wi-Fi 和移动网络、锁屏、强制结束浏览器后回桌，以及恢复后第一手出牌是否只结算一次。
