# Viewport Receipt｜用证据验收 AI 设计

[English](README.md) · [v0.4.1 正式版](https://github.com/averycraftlab/viewport-receipt/releases/tag/v0.4.1) · MIT

**AI 把画面做漂亮了，不代表它能用，也不代表最终交付保留了需求。**

Viewport Receipt 是一套本地优先的设计验收工具，面向使用 AI 生成网页、界面和 HTML 视觉物料的设计师与开发者。它把明确的验收条件、真实浏览器截图、实际导出文件与修复任务连接起来，不依赖大模型 API。

![同一虚构预约页面的真实验收前后对比](docs/viewport-receipt-readme-hero.png)

## 一个容易被漏掉的设计问题

两份宣传单在屏幕上完全一样，同样通过 3/3 的指定文案检查。不过，其中一份导出的 PDF 少了必要的报名条件（`Registration required`）。即便页数与页面尺寸相同，交付文件仍然不同。

**[直接查看两份实际 PDF 的漏字对照（无需安装）](https://github.com/averycraftlab/viewport-receipt/blob/c263fadf87a5f6f8ebd7f3ef622efe90a890ccb5/docs/export-boundary/README.md)**。

![同屏截图、两份实际 PDF 与缺失条件的对比](docs/export-boundary/preview.webp)

因此应分别检查 **屏幕、修订、实际交付文件**。PDF Proof 对两个真实测试 PDF 的物理页进行文本提取和核对：5 项匹配，1 项需要关注，页数都正确。[下载实际报告](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.4.0/pdf-proof.html)。

## 先体验，不安装

[下载 Design Proof Lab（ZIP）](https://github.com/averycraftlab/viewport-receipt/archive/9246c837c092eb0f51f1959257ce7c4c770dc033.zip)，解压后用浏览器打开根目录的 `index.html`。可以比较设计方向、查看真实修订回归报告和 PDF 交付证据、检查视频锁定区间。无需账号或安装；目前是离线演示，不是托管网站。

| 设计阶段 | 实际可体验的证据 |
| --- | --- |
| 界面生成 | [12 秒浏览器实测视频](docs/viewport-receipt-demo.mp4) |
| 设计修订 | [修复报告](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-fixed.html) · [回归报告](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.3.0/copy-review-regressed.html) |
| 最终交付 | [PDF 核对报告](https://github.com/averycraftlab/viewport-receipt/releases/download/v0.4.0/pdf-proof.html) · [原始 PDF 与复现案例](docs/export-boundary/README.md) |

报告为独立 HTML 文件，下载后打开；例子和测试数据均为虚构，不代表客户项目。

## 新增研究预览：验收交互，不只验收截图

正式版仍为 v0.4.1。下面两个开发预览均有实际浏览器截图、可复现代码及通过的 CI：

- **[Agent 授权范围验收](https://github.com/averycraftlab/viewport-receipt/blob/681b2770d004ecf847f99a7939e2eed88e094a4e/docs/agent-approval/README.md)**：同样的首屏，正确版本在 360px 和 1280px 分别通过 12/12 步；故意错误版本在第 6 步暴露未撤销的旧授权。[CI](https://github.com/averycraftlab/viewport-receipt/actions/runs/53120785078)。
- **[真实 Radix 下拉菜单键盘焦点验收](https://github.com/averycraftlab/viewport-receipt/blob/4366a4706e096e13291c71f3a9d0aec57857f7a0/examples/interoperability/radix-dropdown/README.md)**：两个版本的鼠标检查均通过，但错误的集成方式在第 15 步暴露 Escape 后焦点丢失。[CI](https://github.com/averycraftlab/viewport-receipt/actions/runs/53126239381)。

两例均为本地受控测试；Radix 使用原版公开 npm 组件，故意错误的是使用方的集成代码，不是 Radix 缺陷。结果不代表生产权限、安全或完整无障碍认证。复验请使用链接中的开发预览源码。

## 复现四个验收场景

多栏 PPT/PDF 有时会把几个相邻标题提取成一行。[真实三栏 PDF 对照案例](docs/multi-column-proof/README.md) 显示默认模式匹配 0/3（标题实际存在）；v0.4.1 可显式指定逐 PDF 的 content-stream 提取模式，同一文件匹配 3/3，受控漏字版仍提示 1 条遗漏。该模式不自动放宽核对规则，也不代表视觉校验。

需要 Node.js 20+。首先获取确切的 v0.4.1 源码并安装依赖（首次安装需联网）。只想复现上面的 PDF 漏字案例？执行下面三行后直接跳到[第 4 项](#4-最终导出的-pdf-是否保留了指定字段)，无需安装浏览器。HTML 验收使用可信本地文件，不需要 AI API 或上传文件。

```bash
git clone --branch v0.4.1 --depth 1 https://github.com/averycraftlab/viewport-receipt.git
cd viewport-receipt
npm ci
```

第 1–3 项需要 Chromium。安装 Playwright 对应浏览器：

```bash
npx playwright install chromium
```

如果浏览器下载源不可访问，而本机已安装兼容的 Chrome/Chromium，可以改用其可执行文件。例如 macOS（已安装 Google Chrome 时）：

```bash
export CHROMIUM_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
```

第 4 项只需 Poppler，不依赖 Chromium。

### 1. 界面是否经得起手机和桌面检查？

```bash
node audit.cjs examples/before.html --screens audit-output/before --output audit-output/before/report.json --brief audit-output/before/repair.md
node audit.cjs examples/after.html --screens audit-output/after --output audit-output/after/report.json --brief audit-output/after/repair.md
node audit.cjs examples/after.html --actions examples/booking-flow.json --screens audit-output/actions --output audit-output/actions/report.json --brief audit-output/actions/repair.md
```

实际虚构预约案例：修复前手机 17 项、桌面 16 项发现；修复后同一组测量为零。第三条命令运行四个显式离线交互步骤，两个尺寸均通过。前两条默认只输出检查结果，即使发现问题也可能返回 0；如需把严重布局问题当作命令失败，增加 `--fail-on-major`。结果包括原始截图、编号标注、JSON 和修复说明。交互测试不等于真实业务后台完成。

### 2. AI 改版是否保留了已确认文案？

```bash
node audit.cjs copy-proof examples/copy-proof/before.json --out copy-before
node audit.cjs copy-proof examples/copy-proof/after.json --out copy-after
```

针对可信静态 HTML，按指定 CSS 选择器核对文本、已过期短语和初始画面中的文字几何情况。虚构会议物料三份设计稿共 9 条规则，修复前 3 项需要关注，修复后 9 项匹配。第一条返回 1（故意有问题），第二条返回 0；这不是安装失败。

### 3. 修订时有没有改坏已经通过的内容？

```bash
node audit.cjs copy-review examples/copy-proof/before.json examples/copy-proof/after.json --out review-fixed
node audit.cjs copy-review examples/copy-proof/after.json examples/copy-proof/before.json --out review-regressed
```

固定原有验收合同，比较两版 HTML，区分已修复、出现回归、仍待检查和保持通过。上面的正向案例解决 3 条问题，反向案例重新引入 3 条问题，预计退出码依次为 0、1。删除规则或改变规则含义会拒绝比较，而非制造通过。

![实际修订回归报告](docs/copy-proof/revision-preview.webp)

### 4. 最终导出的 PDF 是否保留了指定字段？

**这个案例无需浏览器安装。** 需要安装 Poppler（macOS：`brew install poppler`；Ubuntu：`sudo apt-get install poppler-utils`）。

```bash
node audit.cjs pdf-proof docs/export-boundary/pdf-contract.json --out final-pdf-proof
```

此例故意包含错误 PDF，所以退出码 1 是**预期结果**。检查器按物理页（从 1 开始，不是印刷页码）核对完整提取行和出现次数，核对总页数，并附上实际 PDF 页预览以及文件 SHA-256。

制作自己的合同可以参考 [示例 JSON](docs/export-boundary/pdf-contract.json) 和 [完整参数与限制](README.md#pdf-proof-inspect-the-actual-delivered-file)。使用新的输出目录避免覆盖前次证据。退出码 0 表示指定检查匹配，1 表示需要关注，2 表示无效输入或执行失败。

## 给设计师与编程智能体的协作方式

1. 先确认**本轮不可变的事实、目标视口、成功状态和交付格式**，再生成或修订。
2. 保留原始结果和原合同。把 `repair.md` 与对应的 PNG 一起交给智能体，要求只修复有证据的问题，保留已接受的设计。
3. 使用同一规则复测；若需求真的改变，建立新基线，不把不同合同的结果当成进步。
4. 在导出后的实际文件上核对关键文案，最后由人检查版式、视觉和应用场景。

可选的 [Viewport Receipt agent skill](skills/viewport-receipt/SKILL.md) 提供审查流程。安装 skill 不等于安装命令行工具。

## 两个独立设计工具预览

- **[Art Direction Trials](https://github.com/averycraftlab/viewport-receipt/tree/art-direction-trials)**：同一真实测试内容上比较 6 种原创设计方向，切换中英文长文案、视口和 token，保存可继续编辑的试验并导出 DESIGN.md。72 个受控浏览器组合经过测试，不等于模型遵守设计规范的实测排行。[下载单文件预览](https://github.com/averycraftlab/viewport-receipt/releases/download/art-direction-trials-v0.3.3-preview/art-direction-trials.html)；支持不下载、直接在新标签页查看当前评审报告；浏览器下载启动仍存在间歇失败，详见项目说明。
- **[CutRange Proof](https://github.com/averycraftlab/viewport-receipt/tree/cutrange-proof)**：基于匹配时间线的逐帧画面证据，找出 AI 视频修订中锁定范围被改动、指定修订范围没有发生帧变化的问题。[实际未改动失败报告](https://github.com/averycraftlab/viewport-receipt/releases/download/cutrange-proof-v0.2.0-preview/cutrange-proof-required-missing.html)。不评价声音或画面美感。

两者均为同一仓库中独立源码预览，拥有各自的项目说明、MIT 许可和案例。

## 验收边界

Viewport Receipt 只证明明确条件的实际测量结果，不做整体 UI/UX 评分或 WCAG 认证。HTML 检查不是 OCR、语义事实检查或完整视觉审查。PDF 文本提取不证明文字可见、无重叠、印刷出血、字体色彩或印前合格。视频逐帧证据不证明剪辑质量。仅处理可信输入，报告可能包含私密文字和截图，请在分享前检查。

[English documentation](README.md) · [MIT License](LICENSE)
