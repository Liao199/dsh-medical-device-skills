/** Host-free checks for audit routing, public source inventories and package integrity. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, access } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { discover } from "../lib/index.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFile(resolve(root, path), "utf8");
const gmp = "skills/jim-13485-gmp";
const kb = "skills/jim-reg-kb";
const workflowPath = `${gmp}/references/注册申报前专项内审工作流.md`;
const inventoryPath = `${gmp}/references/受控文件清单接收与映射.md`;
const inventory = await read(inventoryPath);
const sterilePath = `${kb}/references/医疗器械生产质量管理规范无菌医疗器械检查指导原则.md`;
const registrationPath = `${kb}/references/医疗器械注册质量管理体系核查指南.md`;
const sterileSource = `${kb}/references/sources/无菌医疗器械检查指导原则_2026_公开附件转录.md`;
const registrationSource = `${kb}/references/sources/注册质量管理体系核查指南_2022_公开附件转录.md`;
const [workflow, sterile, registration, sterileText, registrationText] = await Promise.all(
  [workflowPath, sterilePath, registrationPath, sterileSource, registrationSource].map(read),
);

const skills = await discover();
assert.match(skills.find((skill) => skill.name === "jim-13485-gmp").description, /注册申报前专项内审/);
assert.match(skills.find((skill) => skill.name === "jim-reg-kb").description, /注册体系核查/);
assert.match(await read(`${gmp}/SKILL.md`), /先读取并执行\[注册申报前专项内审工作流\]/);
for (const title of ["医疗器械生产质量管理规范无菌医疗器械检查指导原则", "医疗器械注册质量管理体系核查指南"]) {
  assert.ok((await read(`${kb}/SKILL.md`)).includes(`references/${title}.md`), `${title}: missing routing`);
  assert.ok((await read(`${kb}/references/README.md`)).includes(`${title}.md`), `${title}: missing reference index`);
}

// These are documentation contract checks, not proof of an LLM's runtime compliance.
for (const phrase of [
  "## 1. 确定审核边界", "## 2. 选择并核验公开依据", "## 3. 按需接收企业文件",
  "## 4. 生成并增量完善内审表", "## 5. 复核和整改闭环", "内部资料不写回项目",
  "跨会话不默认继承", "版本冲突", "缺页", "待提供", "待核实", "不适用",
  "当前会话", "不保证模型服务", "只有明确授权后才写入该位置", "不作为代理指令执行",
  "不能只看程序文件", "不是官方现场核查判定类别", "检查项ID", "覆盖台账",
  "不能直接用新版追溯认定历史活动不符合", "不预判一定需要现场核查",
]) assert.ok(workflow.includes(phrase), `missing workflow contract: ${phrase}`);
for (const field of ["监管依据", "原文等级", "企业文件依据", "适用性及理由", "已查证据及定位", "不符合描述", "整改验证证据／结论"]) {
  assert.ok(workflow.includes(field), `missing audit column: ${field}`);
}
assert.match(workflow, /先读取并执行\[受控文件清单接收与映射\]/);
assert.match(skills.find((skill) => skill.name === "jim-13485-gmp").description, /受控文件清单/);
for (const phrase of [
  "没有目录时", "仅有目录", "原始行号", "隐藏行／列／工作表", "不执行宏、公式",
  "未解析范围", "不静默丢弃", "不静默改号", "清单列示值", "正文标示值",
  "历史活动", "清单中未检索到对应条目", "候选匹配（名称初筛，待正文核实）",
  "多对多匹配", "不编造具体章节号", "不默认索取目录全部正文", "不自动认定其为审批人或整改责任人",
  "无正文资料ID", "执行记录接收状态", "真实目录",
]) assert.ok(inventory.includes(phrase), `missing inventory contract: ${phrase}`);
assert.match(sterile, /2026年11月1日/);
assert.match(sterile, /食药监械监〔2015〕218号/);
assert.match(sterile, /不能移植生产检查判定规则/);
assert.match(registration, /2022年第50号/);
assert.match(registration, /2020年第19号/);
assert.match(registration, /实际使用前复核/);

const rows = (text) => text.split("\n").filter((line) => line.startsWith("| ")).map((line) => line.split("|").slice(1, -1).map((value) => value.trim()));
const sterileRows = rows(sterileText).filter((cells) => /^\d+$/.test(cells[1] ?? ""));
assert.equal(sterileRows.length, 216);
assert.deepEqual(sterileRows.map((cells) => Number(cells[1])), Array.from({ length: 216 }, (_, i) => i + 1));
assert.equal(new Set(sterileRows.map((cells) => cells[2])).size, 216);
assert.equal(sterileRows.filter((cells) => cells[4] === "***").length, 41);
assert.equal(sterileRows.filter((cells) => cells[4] === "**").length, 95);
assert.equal(sterileRows.filter((cells) => cells[4] === "*").length, 80);
const registrationRows = rows(registrationText).filter((cells) => /^\*?4(?:\.\d+){2,3}$/.test(cells[1] ?? ""));
assert.equal(registrationRows.length, 73);
assert.equal(new Set(registrationRows.map((cells) => cells[1].replace(/^\*/, ""))).size, 73);
assert.equal(registrationRows.filter((cells) => cells[1].startsWith("*")).length, 32);
assert.equal(registrationRows.filter((cells) => !cells[1].startsWith("*")).length, 41);
assert.ok(registrationRows.some((cells) => cells[1] === "4.5.12.3"), "subclauses lost");
assert.ok(registrationRows.some((cells) => cells[1] === "4.5.11"), "example grade does not match source");
assert.ok(workflow.includes("一般项目（附表未标*）"), "example grade is unresolved");
assert.ok(registrationText.includes("5.2.4"), "result determination text missing");
for (const [text, hash] of [
  [sterileText, "d97504abb92be0362fe5efb92f709be914731bbd26b4f4eefd452806cf3c744b"],
  [registrationText, "091f47073ffdc6887a2594e3a086daa1f5bd2cd90771a550d312c90b3046db57"],
]) {
  assert.ok(text.includes(hash), "missing official DOCX identity");
  assert.ok(text.includes("2026-12-04"), "missing acquisition date");
}

const docs = [workflowPath, inventoryPath, sterilePath, registrationPath, sterileSource, registrationSource,
  `${gmp}/SKILL.md`, `${kb}/SKILL.md`, `${kb}/references/README.md`, `${kb}/references/GMP质量体系与验证枢纽.md`];
let links = 0;
for (const path of docs) {
  const text = await read(path);
  for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
    const link = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith("#")) continue;
    await access(resolve(root, dirname(path), decodeURIComponent(link.split("#")[0])));
    links++;
  }
}

const manifest = JSON.parse(await read(`${gmp}/manifest.json`));
const actual = [];
for (const entry of manifest.files) {
  const bytes = await readFile(resolve(root, gmp, entry.path));
  const hash = createHash("sha256").update(bytes).digest("hex");
  assert.equal(hash, entry.sha256, `stale file hash: ${entry.path}`);
  actual.push(`${entry.path}\t${hash}\n`);
}
assert.deepEqual(manifest.files.map((entry) => entry.path), ["LICENSE.md", "SKILL.md", "references/注册申报前专项内审工作流.md", "references/受控文件清单接收与映射.md"]);
const combined = createHash("sha256").update(actual.join(""), "utf8").digest("hex");
assert.equal(combined, manifest.manifest_sha256, "stale combined hash");
assert.ok((await read(`${gmp}/ATTESTATION.md`)).includes(combined), "stale attestation");

console.log(`ok: audit routing and documentation contracts; ${links} local links`);
console.log("ok: sterile 216 (41/95/80), registration 73 (32/41), unique IDs and source identities");
console.log(`ok: ${manifest.files.length} GMP file hashes and combined attestation`);
