# dsh-bhky-medical-device-skills

把 5 个医疗器械技能打包成 **DeepSeek Harness（dsh）插件**：`jim-13485-gmp`（GMP / ISO 13485）、`jim-sted-mdr-50k`（国际注册 TD，显示名 jim-STED-MDR-50K）、`jim-reg-kb`（显示名 jim-法规-知识库）、`jim-bartender-ifu`（标签与 IFU）、`jim-checkshelf`（合规自检）。装一次，所有工作区的会话都能按需调用。

## 它做了什么

- 一个 Cordis 插件，`inject: ["skills"]`，在 `ctx.skills` 上注册 provider `medxpert-skills`。
- 扫描包内 `skills/*/SKILL.md`，解析 YAML frontmatter（`name` / `description` / 可选 `invocation`），把每条技能登记进 dsh 的技能目录。
- 正文懒加载：只有模型命中或用户点名时才读 `SKILL.md`，常驻上下文里只有名称与描述。
- 无需 MCP、无运行时依赖、不写用户目录。

## 目录结构

```
dsh-bhky-medical-device-skills/
├─ package.json          # dsh.bundle.patch 指向 cordis.patch.yml
├─ cordis.patch.yml      # bundle 层：insert 本包
├─ lib/index.js          # provider 实现（零依赖）
├─ skills/               # 5 个技能，每个一个目录 + SKILL.md
├─ test/smoke.mjs        # 无宿主自检
├─ NOTICE                # 上游署名
└─ LICENSE               # Apache-2.0（继承上游）
```

## 安装到 dsh

**方式一：插件页（推荐）**

打开 dsh 的插件页，安装规格支持 registry 名、git 主机、tarball、`file:`/`link:` 路径：

```
dsh-bhky-medical-device-skills                                    # 已发布到 npm 时
github:Liao199/dsh-bhky-medical-device-skills                     # 直接吃 GitHub
https://github.com/Liao199/dsh-bhky-medical-device-skills/archive/refs/heads/main.tar.gz
file:C:\path\to\dsh-bhky-medical-device-skills                    # 本地开发
```

安装后 dsh 会把它作为 profile 层加载（因为包内声明了 `dsh.bundle.patch`）；未声明的包只会被当成普通依赖。

**方式二：手动写 profile**

```jsonc
// ~/.dsh/profiles/desktop/package.json
{
  "dependencies": { "dsh-bhky-medical-device-skills": "^0.1.0" },
  "dsh": { "profile": { "bundles": [ /* …原有… */, "dsh-bhky-medical-device-skills" ] } }
}
```
然后在 profile 目录执行 `pnpm install`，重启 dsh。

## 产品注册前专项内审怎么用

选择 `jim-13485-gmp`，在会话里说明产品、首次／变更注册范围、无菌状态及审核目的。公开知识库提供2026年无菌检查指导原则和2022年注册体系核查指南的来源、适用边界及公开附件转录；使用前仍须复核时效和适用的《规范》及附录。

可直接提问：

> 使用 jim-13485-gmp，为【产品／项目】编制注册申报前专项内审表。先生成公开依据框架及最小资料需求，我会在本会话分批提供程序文件和记录。区分监管依据、企业要求、AI建议；缺资料标待提供／待核实，不编造内部文件编号，不直接判符合。先在会话输出可复制到Excel的表格，内部资料不写回项目或上传外部知识库。

如果手上只有受控文件清单，也可以先提供：技能会按工作表和行号整理目录，按审核范围筛选候选文件，列出清单列示版本与下一批最小资料需求。清单、正文和执行记录分层登记；仅有目录不能推断条款或判执行符合，未检索到条目也不能直接判公司缺制度。真实清单和映射只在会话使用，不固化进公共项目。

每批正文注明文件名、编号、版本、生效日期和收到范围（全文／部分章节）。技能先更新会话文件台账，再增量完善内审项；清单与正文版本有冲突时先确认活动适用版本。没有清单也可直接提供正文。正式内审还须遵循企业内审程序。需要保存含内部信息的审核表时，另行确认导出范围和位置。

**边界**：技能文档约束代理的行为，不是数据隔离或自动删除机制。手动粘贴也会向所用模型服务提供内容，请遵守企业AI规定并脱敏；新会话不默认继承旧会话企业文件。

## 验证

```bash
npm test
# provider冒烟 + 内审路由、公开检查表数量/等级、相对链接及GMP指纹检查
# 不依赖宿主；不能替代模型在真实会话中的端到端验收
```

宿主内验证：新开一个会话，问「ISO 13485 质量手册怎么搭」或直接说「用 jim-13485-gmp」，技能出现在目录里即装配成功。

## 与「手工放进 ~/.dsh/skills」的区别

| | 插件（本仓库） | 手工目录 |
|---|---|---|
| 分发 | npm / GitHub / tarball，一条 spec | 解压到 `~/.dsh/skills` |
| 升级 | 改版本号重装 | 覆盖目录 |
| 生效范围 | 该 profile 的所有工作区 | 该用户所有工作区 |
| 目录来源标记 | `source: custom`，provider 名为 `medxpert-skills` | `source: user-dsh` |
| 冲突 | 同名技能可能与手工目录重复 → **切换时先删掉 `~/.dsh/skills` 下的旧副本** | — |

## 迁移到插件时清掉手工副本

```powershell
Get-ChildItem "$env:USERPROFILE\.dsh\skills" -Directory |
  Where-Object { $_.Name -match '^(medical-device-|medxpert-|med-reg-)' } |
  Remove-Item -Recurse -Force
```

## 许可

技能内容基于 [zhaoxinghua09-cell/medxpert-skills](https://github.com/zhaoxinghua09-cell/medxpert-skills)，本包的扩展与改动见 `NOTICE`，许可沿用上游：

| 范围 | 许可 | 文本 |
|---|---|---|
| 保留的 `jim-13485-gmp`（frontmatter 声明 `license: MIT`） | MIT | `LICENSES/MIT.txt` |
| 外壳代码（package.json / cordis.patch.yml / lib / test） | Apache-2.0 | `LICENSE` |

`NOTICE` 记录了来源、快照日期、逐技能许可归属、改动清单与商标说明。上游 README 末尾另有一句“禁止商用转载”，与 Apache-2.0 条款冲突；本包按许可文件条款分发，商用前请先向上游取得书面确认。

本包是**非官方打包**：不使用作者名称或标识暗示背书，也不分发上游的 logo / 图标等二进制资产。

技能输出为方法论与资料导航，不构成法规意见。
