# legal-agent · 法律复核 Skill

**同一条引文，能不能支持写在它前面的那句话？**

我把原来四个角色做的事收进了一个 [Skill](skills/legal-agent/SKILL.md)。检索要能回到原文，分析要列成立条件，写作要保留限定语，复核要能指出哪一句需要改。可以交给一个助手完成，无需部署服务或先组建一支智能体团队。

## 一分钟看懂

举个虚构的例子。协议第 4 条写着「乙方收到甲方书面验收确认后，可以申请付款」。草稿引用的也是第 4 条，却写成「乙方可以随时申请付款」。

| 要查什么 | 这次能发现什么 |
| --- | --- |
| 核引注 | 两版都引用 M1，出处相同 |
| 比底稿 | 草稿把「收到书面确认后」换成了「随时」 |
| 回原文 | 条款谈的是申请付款的条件，不能据此断定付款已到期 |
| 给改法 | 建议写成「依协议第 4 条，乙方收到甲方书面验收确认后，可以申请付款。」另查验收确认书及送达记录 |

[输入样例](skills/legal-agent/references/example.json) · [示范复核意见](skills/legal-agent/references/review.md) · [旧质检漏检的复现](https://github.com/xiaobuqiao710-cmd/multi-agent-collaboration/tree/main/experiments)

## 在 Codex 中使用

把 [skills/legal-agent](skills/legal-agent) 整个目录放到用户技能目录。以下命令适用于首次安装，若已有同名目录请先核对版本。

```sh
git clone https://github.com/xiaobuqiao710-cmd/legal-agent.git
cd legal-agent
mkdir -p "$HOME/.agents/skills"
test ! -e "$HOME/.agents/skills/legal-agent" && cp -R skills/legal-agent "$HOME/.agents/skills/"
```

在新会话里附上已脱敏的材料和文稿，可以这样提问。

> $legal-agent 请从原始问题出发复核这份底稿和成稿。逐条标出漏项、引证位置、条件变化和相反解释。优先给我影响结论的改法，证据不够的列明还缺什么。

也可只核对一段。不要把客户原件提交到公开仓库。

## 有结构化材料时

自带的 [检查脚本](skills/legal-agent/scripts/review.mjs) 只读标准输入，无网络请求或第三方依赖。Node.js 18+。在仓库根目录运行下面的命令。

```sh
node skills/legal-agent/scripts/review.mjs < skills/legal-agent/references/example.json
```

示例故意改掉了前提，会输出 `CONCLUSION_CHANGED` 并返回 1。返回 0 表示所给字段一致，返回 2 表示输入异常。脚本能核对争点和材料编号、发现结论文本变化。它会标出同义改写，也会漏掉两版共同的错误。是否支持该结论，仍要逐项核对原始依据、适用版本与事实。

## 设计来源和测试

最早的[四角色实验](PROTOTYPE.md)能打回漏写的章节，却放过了结论反转。旧引擎、桌面端和预设保留作实验记录。**安装 Skill 只需要上面一个目录**，不读取旧样本库，也不把原型的通过状态当作法律结论。

```sh
node --test test/skill.test.mjs
node test/run.mjs
```

[多智能体协作手记](https://github.com/xiaobuqiao710-cmd/multi-agent-collaboration) · [MIT](LICENSE)。用于辅助复核，重要结论请由具备相应资质的专业人员审阅。
