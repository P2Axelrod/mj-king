# 四人私有积分榜

1. 使用个人账号 P2Axelrod 创建私有仓库 `mj-king-data`，建议勾选 README。通过 Settings → Collaborators 邀请三位好友。接受后，协作者都能改写仓库，请勿放入其他数据。
2. 四位玩家分别在 [测试版首页](https://p2axelrod.github.io/mj-king/test/) 打开「积分榜 → 连接私有仓库」。先连接再开桌或加入。不要在他人发来的 HTML 文件、仿冒站点或聊天中填写凭据。
3. 每人仅使用自己的短期访问令牌。仓库所有者优先使用仅限这个仓库的细粒度令牌，Contents 设为 Read and write。GitHub 对个人仓库协作者的细粒度授权有限制。经典令牌的 repo 权限可能覆盖该用户能访问的其他私有仓库。若不能接受此范围，请保留本机记录，勿授权。详情见 [GitHub 令牌权限](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)。
4. 连接时会补传本机待传的全部好友局，之后由每局结算时的房主自动上传。网络恢复可重试。各人打开云榜可刷新。刷新网页、关闭页面或跳转后需要重新连接。断开不会撤销 GitHub 上的令牌，可在 GitHub 设置中另行撤销。
5. 新版写入 `test/scores-v2.json`，正式环境预留 `live/scores-v2.json`。原有 v1 文件只读，按局号去重。每条为随机局号、房主设备的结算时间和四家各自的昵称、净得分、胡牌标记、结果、明杠暗杠补杠次数、番数和主牌型。旧记录没有日期，不计入日期筛选和连胜。按昵称汇总，请固定使用不同昵称。Git 提交还会产生提交者、时间等元数据。
6. 同一局号重复提交只计一次。相同局号结算不一致时，停止本次写入，保留本机待传和云端记录，需人工核对。文件接近 950000 字节时暂停写入，需要归档。清除浏览器数据会丢失尚未成功上传的记录。旧版本仅有累计分，未自动导入。清空本机记录不会删除云端战绩。

本地测试可运行 `node tests/rankcheck.cjs` 和安装 Playwright 后的 `node tests/cloud-test.cjs`。测试拦截全部网络请求，不需要真实凭据。
