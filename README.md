# magpie-agent-delta

> Use any AI model in [Delta](https://delta.dev) (by Zed Industries) through [magpie](https://usemagpie.ai).

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![magpie-plugin](https://img.shields.io/badge/topic-magpie--plugin-orange.svg)](https://github.com/topics/magpie-plugin)

## Features

- **Any Model Routing**: Switch Delta to Claude, GPT, DeepSeek, Gemini, MiniMax, or any custom routing group in one click via Magpie.
- **Reasoning Effort Passthrough**: Automatically maps model reasoning / thinking effort (`low`, `medium`, `high`, `xhigh`, `max`) into Delta's `reasoning_efforts`.
- **Accurate Context Windows**: Dynamically passes the model's actual context window (`context_window`) and output token limit (`max_output_tokens`).
- **Safe Stash & Clean Restoration**: Configures Magpie as the active custom provider under `native.custom_providers`. Magpie's built-in stash mechanism (`stash.json`) automatically backs up pre-existing custom providers and restores them completely when disconnected (`magpie delta default`).
- **Library Ecosystem Synchronization**: Bridges Magpie's Library skills and MCP tools directly into `~/.agents/skills`, `~/.agents/mcp.json`, and `~/.agents/AGENTS.md`.

---

## Installation & Usage

### Method 1: Via CLI (Local Development)
```bash
# Add from local packages folder
magpie plugin add ./packages/delta

# Connect Delta to a model
magpie delta codearts/glm-5.3-flash

# Disconnect and restore original configuration
magpie delta default
```

### Method 2: Via npm (Once Published)
```bash
magpie plugin add @magpie-community/agent-delta
```

---

## How It Works

This agent integration is built against Magpie's Agent Plugin Specification and targets Delta's native engine:
1. **Config Discovery**: Discovers Delta's configuration path (`%APPDATA%\delta\settings.json` on Windows, `~/Library/Application Support/Delta/settings.json` on macOS, `~/.config/delta/settings.json` on Linux). Magpie's embedded JS engine (MoeJS) exposes no `process` global, so the platform is read off the executing script's path: a drive letter or a backslash means Windows, a home under `/Users/` (or a path under `/private/`, `/var/folders/`) means macOS, and anything else is Linux.
2. **Native Custom Provider Configuration**: Configures the `Magpie` OpenAI-compatible gateway into `native.custom_providers` adhering to Delta's `StoredSettings` schema.
3. **Worker Profile Binding**: Sets the active worker model (`portable.profiles.worker.model`). Subagent profiles inherit this model by default.
4. **Library Bridging**: Maps Library assets to Delta's native paths (`~/.agents/skills`, `~/.agents/mcp.json`, and `~/.agents/AGENTS.md`).
5. **Clean Unwire**: Magpie automatically restores the original custom providers and profiles on disconnect, leaving no orphaned objects.

### Known limits

- **A signed-in Delta account keeps its settings elsewhere.** On macOS, Delta
  writes the account's settings to
  `~/Library/Application Support/Delta/<user_id>/settings.json` (on Windows,
  `%LOCALAPPDATA%\delta\user_<id>\settings.json`); that file holds only `boot`
  and `secure`, and `secure` is an AES-256-GCM blob whose key lives in the OS
  keychain under `settings-key-v1`. Decrypted, it is
  `{ cloud_version, content, pending_base }`, and custom providers live at
  `content.native.custom_providers`. A moejs agent plugin has no keychain, no
  crypto and no `node:fs`, so it can only write the plain-text local
  `settings.json` this plugin targets: the one Delta reads when no account is
  signed in. Adding models to a signed-in Delta needs an adapter inside magpie
  itself, not a plugin.
- **Windows is unverified against a signed-in Delta.** The Windows path and the
  Windows credential location (`zed:url=<base_url>` in Credential Manager) come
  from static analysis of `delta.exe` v0.19.2; this repository has no Windows
  machine to test on.

---

## 中文说明

### 🌟 特性

- 🔄 **全模型支持**: 在 Magpie 中一键将 Delta 切换至任意大模型或自定义路由组。
- 🧠 **思考等级透传**: 自动将模型推理思考深度同步至 Delta 的 `reasoning_efforts`。
- 📏 **精准上下文窗口**: 动态传递各模型的实际上下文窗口长度与最大输出 Token。
- 🖥️ **三平台路径识别**: Windows 写 `%APPDATA%\delta\settings.json`，macOS 写 `~/Library/Application Support/Delta/settings.json`，Linux 写 `~/.config/delta/settings.json`；同时声明 `dir`，只装了 `Delta.app`、命令行 `delta` 不在 PATH 上时也能在 Magpie 的 Agents 列表里看到 Delta。
- 🛡️ **安全暂存与平滑还原**: 在 `native.custom_providers` 中配置 Magpie 网关。Magpie 自动暂存用户原有的 Custom Provider，断开连接时（`magpie delta default`）原样恢复，不残留多余键值。
- 📚 **Library 生态互通**: 自动对齐 Magpie 的 Library（Skills、MCP）到 Delta 原生识别的 `~/.agents/skills` 与 `~/.agents/mcp.json`。

### ⚙️ 使用说明

```bash
# 本地加载插件
magpie plugin add ./packages/delta

# 切换 Delta 绑定的模型
magpie delta <provider/model>

# 断开连接并还原原有配置
magpie delta default
```

### ⚠️ 已知限制

- **登录 Delta 账户后，配置不在上面这个文件里。** macOS 下 Delta 会把账户设置写到 `~/Library/Application Support/Delta/<user_id>/settings.json`（Windows 为 `%LOCALAPPDATA%\delta\user_<id>\settings.json`），顶层只有 `boot` 和 `secure`，`secure` 是 AES-256-GCM 密文，密钥在系统钥匙串里（账户名 `settings-key-v1`）。解密后是 `{ cloud_version, content, pending_base }`，自定义供应商在 `content.native.custom_providers`。moejs 插件没有钥匙串、没有 crypto、也没有 `node:fs`，只能写本插件针对的明文本地 `settings.json`（未登录 Delta 账户时使用）。要让登录态 Delta 也出现模型，需要在 Magpie 本体里做 Delta 专用适配，插件层做不到。
- **Windows 侧未在登录态下实测。** Windows 路径与凭据位置（Credential Manager 中的 `zed:url=<base_url>`）来自对 `delta.exe` v0.19.2 的静态分析，本仓库没有 Windows 机器可验证。

---

## License

[MIT](LICENSE) © [KuaaMU](https://github.com/KuaaMU)
