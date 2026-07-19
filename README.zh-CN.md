# Policy Patchbay

[English](README.md)

**Policy Patchbay 将 OPA/Rego、Conftest 结果与规范化策略清单转换为离线、可解释的规则覆盖、矛盾决策、例外链和变更影响图。** 当前状态：**v0.1.0**。

![运行中的 Policy Patchbay](docs/assets/patchbay-demo.png)

- 找出某个资源发生冲突时参与其中的具体规则。
- 禁用一条规则后，立即重算图和报告。
- 本地导出已脱敏的 Markdown/JSON，不上传导入的策略。

## 快速开始

```bash
npm ci
npm run dev
```

Vite 输出本地地址后打开它。项目会自动加载提交在仓库内的 Kubernetes 样例：3 组故意冲突、2 条定向例外。

```bash
npm run demo
npm run package
```

`npm run demo` 使用与界面相同的核心分析器，在 `dist-release/demo-conflict-report.md` 生成真实报告。

## 功能与边界

- 导入 Rego 规则头、Conftest failure 与 YAML/JSON 规范化清单。
- 统一 rule、resource、decision、exception 领域模型。
- 展示 React Flow 关系图、规则覆盖、冲突、例外链和未覆盖资源。
- 模拟禁用规则，并显示受影响资源。
- 导出 Markdown/JSON 冲突报告；可能含敏感信息的键会脱敏。

它不是 OPA 执行引擎、admission controller、Terraform runner 或云扫描器；定位是与它们配合使用的离线解释工作台。

## 输入到输出示例

导入 [`examples/kubernetes-conflicts.json`](examples/kubernetes-conflicts.json)：privileged Pod、latest-tag Deployment 与 internal-ingress Service 分别匹配 allow 和 deny，因此显示 3 组冲突。`breakglass-privileged` 和 `approved-latest` 只抑制其列出的 deny 规则。无效输入会显示解析错误，绝不会被当成 allow。

## 架构、测试与隐私

领域核心不依赖 React 或网络；详见 [架构](docs/ARCHITECTURE.md)。浏览器内本地处理，没有遥测、服务端、账号或远程适配器；详见[隐私与安全](docs/PRIVACY_AND_SECURITY.md)。

```bash
npm run lint && npm run typecheck && npm run test:coverage && npm run test:e2e && npm run build
npm run package
npm run release-check
```

支持 make 的环境可运行 `make verify`、`make demo`、`make package`、`make release-check`；Windows 可使用等价 `npm run` 命令。测试覆盖核心规则、解析、状态变化、错误输入、脱敏、样例集成和 3 条浏览器路径；core/adapters 当前行覆盖率为 100%。

## 差异化与贡献

公开仓库抽样未发现同名且高度同构的活跃项目；相邻项目多侧重执行、部署或生成策略，本项目侧重跨来源规则关系解释与变更模拟。详见[竞品扫描](docs/COMPETITOR_SCAN.md)。贡献前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)、[SECURITY.md](SECURITY.md) 与 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。
