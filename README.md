# Personal Workbench · 个人工作台

一个可以离线使用的中文工作台。用「今日焦点」确定先做什么，在「今天待办」安排截止日期和优先级，在「项目跟进」记录下一步和卡点。随手记下的想法可以加标签，也可以在「每周复盘」回顾进度。

## 第一次打开

1. 下载并解压项目，用桌面版 Chrome 或 Edge 双击打开 `index.html`。如果默认浏览器不支持选择目录，右键选择「打开方式」。页面无需安装依赖或启动服务器。
2. 点击「选择目录」，选一个专用文件夹并允许读写。要配合下面的脚本使用，可以在项目根目录新建 `data/` 并选中它。
3. 如果目录里已有 `workbench.json`，页面会读取其中的数据。空目录会载入虚构的 9 个任务、3 条笔记和 2 个项目。浏览完可到「数据说明」点击「清空示例」，保留自己新增的记录。
4. 修改会自动保存。看到「已保存」后再关闭页面。若浏览器要求重新授权，选择上次的目录。

在「数据说明」可以导出 JSON 备份，也可以导入备份并选择合并或覆盖。建议定期把备份另存到安全位置，覆盖前先备份当前内容。

## 本地文件

以所选目录为起点，`workbench.json` 是主数据文件，包含 `v`、`tasks`、`notes`、`projects` 和 `meta`。任务的 `pid` 引用项目的 `id`，无关联时为空字符串。优先级为 1 到 4，1 最高。截止日期采用 `YYYY-MM-DD`，可留空。

每次写入主文件后，页面还会更新以下三张表。CSV 供查看和分析，直接编辑会在下次写入时被覆盖。

| 文件 | 主要内容 |
| --- | --- |
| `exports/办公任务.csv` | 标题、优先级、创建及截止日期、所属项目、完成状态 |
| `exports/灵感速记表.csv` | 内容、备注、日期和标签 |
| `exports/项目表.csv` | 项目名称、当前阶段、下一步、卡点和状态 |

CSV 使用带 BOM 的 UTF-8 编码和 CRLF 换行。布尔值为 `TRUE` 或 `FALSE`，日期写作 `YYYY-MM-DDT00:00:00Z`，缺失日期留空。`_id` 取非空的 `remoteId`，否则使用本地 `id`。

## 外观

点击「主题外观」切换 Notion（`notion`）、Claude（`claude`）、石印 Litho（`litho`）、杏仁看板（`almond`）和朱墨头版（`vermilion`）。每套皮肤都可选浅色、深色或自动跟随系统。外观设置仅保存在浏览器中。

## 可选脚本

在项目根目录运行。前三个脚本使用 Node.js，快照脚本使用 PowerShell。脚本默认处理项目下的 `data/`，不会跟随浏览器选择的其他目录。使用脚本写文件前先关闭工作台。

| 命令 | 用途 |
| --- | --- |
| `node scripts/verify.mjs` | 检查主文件结构、优先级和项目引用，提醒任务 CSV 是否过旧。没有主文件时只检查内嵌示例。 |
| `node scripts/verify.mjs --against data/backup.json` | 校验主文件并与指定备份比较三张表的记录数，需要已有主文件。 |
| `node scripts/import.mjs data/backup.json data/workbench.json` | 从页面导出的备份提取 `data` 并覆盖目标文件。示例中的两个路径也是默认值。 |
| `node scripts/export-csv.mjs` | 从主文件生成三张表到 `data/exports.generated/`。可依次传入其他主文件路径和输出目录。 |
| `./scripts/maintain.ps1 -Mode snapshot` | 数据有变化时，将主文件与 `data/exports/` 下的 CSV 压缩到 `snapshots/`，保留最近五份。 |

维护脚本默认使用 `snapshot`。显式使用 `-Mode publish` 还会提交已跟踪的页面、文档和脚本等改动，并执行 `git push`，需要事先配置 Git 身份和上游分支。运行前请检查待发布内容。

`data/` 和 `snapshots/` 已加入 Git 忽略规则。保存在其他位置的个人数据和备份需要自行保护。

更多说明见[已知限制](docs/KNOWN-LIMITATIONS.md)和[皮肤设计稿](docs/skin-directions.html)。
