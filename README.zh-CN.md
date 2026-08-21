# SipShuffle

**用一个 JSON 文件生成可复现、可打印的线下盲品实验包，并在本地分析回收的 CSV。**

SipShuffle 解决盲品里最容易出错但又很琐碎的环节：呈现顺序、暴露样品名、盲码重复、回收表与计划不匹配，以及手工统计。它离线运行、零运行时依赖，并把主持人真值与参与者材料分目录输出。

[English README](README.md) · [产品规格](docs/spec.md) ·
[方法与限制](docs/methods.md) · [故障修复](docs/troubleshooting.md)

## 已实现功能

- 三角测试尽量均匀分配 `AAB/ABA/BAA/BBA/BAB/ABB` 六种序列；
- 排序测试使用 Williams 设计，完整区组平衡位置与一阶顺序效应；
- 每一次倒样使用唯一且不以 0 开头的三位盲码；
- 单独生成主持人倒样表、主持人密钥、参与者票据和回收 CSV；
- 三角测试输出精确二项上尾概率；排序测试输出平均名次、名次和、第一名票数与呈现位置分解；
- 相同配置与种子生成字节一致的计划。

它没有账号、服务器、追踪代码、AI 品鉴词或隐式网络请求。

## 五分钟运行

需要 Node.js 22 或更高版本。

```bash
git clone https://github.com/KanadeK/sipshuffle.git
cd sipshuffle
npm ci
node bin/sipshuffle.js demo triangle --out build/my-first-tasting
```

随后打开：

- `build/my-first-tasting/host/host-key.html`：主持人私密倒样密钥；
- `build/my-first-tasting/participants/ballots.html`：参与者打印票据；
- `build/my-first-tasting/participants/responses.csv`：回收模板。

不要把整个 `host/` 目录交给参与者。
标题和提示语会原样（经过安全转义）打印在票据上，因此这两个字段也不要写入样品 ID 或真实名称。

## 创建和分析自己的盲品

复制 [三角测试示例](examples/triangle-coffee.json) 或
[排序测试示例](examples/rank-water.json)，然后运行：

```bash
node bin/sipshuffle.js check study.json
node bin/sipshuffle.js build study.json --out build/session
```

盲品结束后填写生成的 CSV，并使用同一次生成的主持人计划分析：

```bash
node bin/sipshuffle.js analyze build/session/participants/responses.csv \
  --plan build/session/host/plan.json \
  --out build/results
```

`results.json` 供程序读取，`results.html` 可直接浏览或打印。修改配置或种子后会得到另一套计划，旧响应表不能与新计划混用。

## 验收命令

```bash
npm run verify
```

它会运行输入边界检查、24 项单元/集成测试、两套端到端样例、真实打包、干净目录安装，以及安装后 CLI demo。成功时必须出现：

```text
SIPSHUFFLE_ACCEPTANCE=PASS triangle=9/12 rank=bold>light>still
SIPSHUFFLE_PACKAGE_SMOKE=PASS package=sipshuffle-0.1.0.tgz
```

如果失败，从第一条失败命令开始按 [故障修复文档](docs/troubleshooting.md) 处理，不要通过删除计划或随意改种子掩盖错误。

## 解释边界

SipShuffle 提供实验顺序与统计摘要，但不会替你选择样本量，不证明实际差异大小或产品等效，也不构成 ISO/ASTM 专业认证。余味很强的样品可能不适合三角测试。解释结果前请阅读 [方法与限制](docs/methods.md)。

项目采用 MIT 许可证。贡献流程见 [CONTRIBUTING.md](CONTRIBUTING.md)，安全问题请按 [SECURITY.md](SECURITY.md) 私下报告。
