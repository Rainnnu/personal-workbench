# Personal Workbench · 个人办公工作台

A single-file, offline-first workbench for tasks, notes and projects — open `index.html` in Chrome, pick a folder, and everything is saved as plain JSON + CSV on your own disk.

一个**单文件**的个人办公工作台：任务、灵感速记、项目跟踪都在一个页面里。双击 `index.html` 打开，数据存成本地 JSON 与 CSV，不联服务器、不需要安装。

![杏仁看板](docs/screenshots/almond-light.png)

## 特性

- **单文件页面**：`index.html` 一个文件搞定界面与逻辑，双击即可用，断网也能用。
- **本地优先**：数据通过 File System Access API 写入你选择的目录，`workbench.json` 是唯一真相，另自动生成三个 CSV 便于 Excel 处理。
- **六套皮肤 × 明暗**：Notion、Claude、石印 Litho、杏仁看板、朱墨头版、琉璃晴 Glassy；其中杏仁看板是项目看板版式，朱墨头版把当天最重要的事放大成头版，琉璃晴 Glassy 采用晴空薄荷渐变、磨砂琉璃文件夹收纳展开、多列任务卡片、交互式完成率饼图与治愈时间线。
- **手感细节**：litho 皮肤支持把任务拖到「今天 / 明天」或另一行，直接改日期和顺序，带吸附回弹；所有动效尊重 `prefers-reduced-motion`。
- **行内编辑与撤销**：双击标题直接改；删除、清空、批量顺延后有 6 秒撤销窗口。
- **零依赖**：没有 npm 包、没有构建步骤、没有后台进程。

## 快速开始

1. 用 Chrome 或 Edge 打开 `index.html`（`file://` 直接打开即可）。
2. 首次启动会让你选一个目录作为数据目录，建议新建一个空文件夹。
3. 页面会写入 `workbench.json`，之后每次改动自动保存，并同步重写 `data/exports/*.csv`。

> 首次打开看到的是内置的示例数据；选了目录并保存后，就以你自己的数据为准。
> 目录被移动或权限失效时，页面会提示重新选择；数据仍在磁盘上，不会丢。

## 数据格式

```
选定的目录/
├─ workbench.json        # 唯一真相：tasks / notes / projects / meta
└─ exports/
   ├─ 办公任务.csv
   ├─ 灵感速记表.csv
   └─ 项目表.csv
```

- JSON 使用 2 空格缩进，方便 git diff 与人工查看。
- CSV：UTF-8 BOM、CRLF 换行、布尔用 `TRUE/FALSE`、日期用 `YYYY-MM-DDT00:00:00Z`；`_id` 列取 `remoteId || id`。
- 字段结构由页面的 `normalize()` 约束；不要手改出未知字段，会被清洗掉。

## 脚本（可选）

页面本身不需要 Node。仓库里的脚本用于数据维护与自检：

```bash
node scripts/verify.mjs            # 结构校验，检查三张表能否正常读回
node scripts/export-csv.mjs        # 由 workbench.json 重新生成 CSV
node scripts/import.mjs            # 从备份 JSON 导入
```

`scripts/maintain.ps1` 是作者自用的小工具：`-Mode snapshot` 打包数据、`-Mode publish` 提交并推送（配合定时任务）。它默认指向仓库根目录，可以按需改。

## 皮肤

| 皮肤 | 气质 |
|---|---|
| Notion | 灰白、克制、几乎无装饰 |
| Claude | 暖纸感、衬线标题、暖棕强调 |
| 石印 Litho | 矿物灰纸 + 松墨青 + 建筑细线，带景深与拖拽手感 |
| 杏仁看板 | 图标栏 + 按项目分列的看板，底栏出详情 |
| 朱墨头版 | 宋体大标题、报纸头版式，把今日焦点放大 |
| 琉璃晴 Glassy | 晴空浅蓝渐变 + 清新薄荷绿强调 + 磨砂琉璃文件夹收纳展开 + 多列任务卡片 + 交互式饼图与治愈时间线 |

![石印 Litho](docs/screenshots/litho-light.png)

![朱墨头版](docs/screenshots/vermilion-light.png)

切换在右上角主题菜单里，选择记在浏览器本地，不写进数据文件。

## 兼容性

- 只在桌面版 Chromium（Chrome / Edge）验证过；File System Access API 需要较新版本。
- 移动端与窄屏不是目标场景。

## 已知限制

见 [docs/KNOWN-LIMITATIONS.md](docs/KNOWN-LIMITATIONS.md)。

## 许可证

[Apache License 2.0](LICENSE)。