// Delta (delta.dev by Zed Industries) as a magpie coding agent.
// Settings are stored in settings.json:
// - Windows: %APPDATA%/delta/settings.json  (written as ~/AppData/Roaming/delta/settings.json)
// - macOS:   ~/Library/Application Support/Delta/settings.json
// - Linux:   ~/.config/delta/settings.json
//
// Delta's settings root struct is StoredSettings with 3 fields: version, portable, native.
// Custom providers belong in: native.custom_providers
// Worker model belongs in: portable.profiles.worker.model
// Skills, AGENTS instructions, and MCP belong in: ~/.agents
//
// Known limit (see "Known limits" in README.md): with a Delta account signed in,
// Delta reads its settings from the account store
// (macOS ~/Library/Application Support/Delta/<user_id>/settings.json,
//  Windows %LOCALAPPDATA%\delta\user_<id>\settings.json),
// where they are an AES-256-GCM blob under the `secure` key and the key lives in
// the OS keychain as `settings-key-v1`. The file below is Delta's signed-out /
// local settings file, which is all a moejs plugin can reach.

/**
 * Read the platform off the executing script's path.
 *
 * MoeJS (Magpie's embedded JS engine for agent plugins) exposes no `process`
 * global, so there is no `process.platform` to read. It does fill
 * `new Error().stack` with the absolute path of the executing script, and that
 * path says which platform this is:
 * - Windows: a drive letter (`C:\` or `C:/`), or any backslash
 * - macOS:   a home under /Users/, or a path under /private/ or /var/folders/
 * - Linux:   anything else (the fallback)
 *
 * @param {string} stack
 * @returns {"win32"|"darwin"|"linux"}
 */
export function detectPlatform(stack) {
  const text = typeof stack === "string" ? stack : "";
  // The drive letter has to start a path, so a POSIX path that merely mentions
  // one (say a folder named `C:`) is not read as Windows.
  if (/(?:^|[\s("'\[])[A-Za-z]:[\\/]/.test(text) || text.includes("\\")) return "win32";
  if (text.includes("/Users/") || text.includes("/private/") || text.includes("/var/folders/")) {
    return "darwin";
  }
  return "linux";
}

/**
 * The platform this plugin is running on, preferring `process` when the host
 * provides one and falling back to the script path.
 * @returns {"win32"|"darwin"|"linux"}
 */
function currentPlatform() {
  if (typeof process !== "undefined" && process && process.platform) return process.platform;
  return detectPlatform(new Error().stack || "");
}

/**
 * Determine Delta's settings.json path based on platform.
 *
 * @param {string} [stackOverride] - Optional stack string for unit testing.
 * @returns {string} Path template for Magpie expansion.
 */
export function getDeltaConfigPath(stackOverride) {
  // An explicit stack wins, so the platform branches stay testable off-platform.
  const platform = typeof stackOverride === "string"
    ? detectPlatform(stackOverride)
    : currentPlatform();

  if (platform === "win32") return "~/AppData/Roaming/delta/settings.json";
  if (platform === "darwin") return "~/Library/Application Support/Delta/settings.json";
  return "~/.config/delta/settings.json";
}

/**
 * Where Delta installs itself, for the platforms whose app bundle magpie can
 * find when the CLI is not on PATH. Delta ships both, and magpie lists an agent
 * that has either; with `bin` alone, a Mac that has only Delta.app shows no row.
 *
 * Linux ships a bare `delta` binary with no bundle, so there `bin` alone decides.
 *
 * @param {string} [stackOverride] - Optional stack string for unit testing.
 * @returns {string|undefined}
 */
export function getDeltaInstallDir(stackOverride) {
  const platform = typeof stackOverride === "string"
    ? detectPlatform(stackOverride)
    : currentPlatform();

  if (platform === "win32") return "~/AppData/Local/Programs/Delta";
  if (platform === "darwin") return "/Applications/Delta.app";
  return undefined;
}

export const agent = {
  id: "delta",
  name: "Delta",
  bin: "delta",
  config: getDeltaConfigPath(),
  format: "json",
  model: "portable.profiles.worker.model",
  ua: ["delta", "zed"],
  notice: "Restart Delta if the model picker does not update immediately.",
  icon: "https://delta.dev/favicon.svg",
  library: {
    instructions: "~/.agents/AGENTS.md",
    mcp: "~/.agents/mcp.json",
    mcpFormat: "zed",
    skills: "~/.agents/skills",
  },
};

// Only set where Delta ships an app bundle, so a Linux install is found by `bin`
// alone and a Mac or Windows install is found even without the CLI on PATH.
const installDir = getDeltaInstallDir();
if (installDir) agent.dir = installDir;

/**
 * Configure Delta to connect to magpie's local gateway.
 * @param {Object} context
 * @param {Object} context.gateway - { url, v1, key }
 * @param {Object} context.model - { id, name, context, output, efforts }
 * @param {Array} [context.models] - list of all active models in magpie
 */
export function connect({ gateway, model, models }) {
  let deltaModels = (models || []).map((m) => ({
    id: m.id,
    context_window: m.context || 128000,
    max_output_tokens: m.output || 16384,
    reasoning_efforts: Array.isArray(m.efforts) ? m.efforts : [],
    parallel_tool_calls: true,
    interleaved_reasoning: false,
  }));

  if (deltaModels.length === 0 && model?.id) {
    deltaModels = [
      {
        id: model.id,
        context_window: model.context || 128000,
        max_output_tokens: model.output || 16384,
        reasoning_efforts: Array.isArray(model.efforts) ? model.efforts : [],
        parallel_tool_calls: true,
        interleaved_reasoning: false,
      },
    ];
  }

  const targetModelId = model?.id || deltaModels[0]?.id || "";

  const headers = [];
  if (gateway?.key) {
    headers.push({
      name: "Authorization",
      value: `Bearer ${gateway.key}`,
    });
  }

  const magpieProvider = {
    name: "Magpie",
    base_url: gateway?.v1 || "http://127.0.0.1:3425/v1",
    api_mode: "open_ai_chat_completions",
    headers,
    models: deltaModels,
  };

  return {
    "native.custom_providers": [magpieProvider],
    "portable.profiles.worker.model": targetModelId,
  };
}
