const excludedAgentModel = /(?:embed(?:ding|qa)?|whisper|speech|transcri|text-to-speech|\btts\b|(?:^|[-_/])audio(?:[-_/]|$)|realtime|moderation|rerank|re-rank|dall[-_ ]?e|image[-_ ]?gen|guardrail|(?:^|[/_-])pii(?:$|[/_-])|gliner|safety|nemoguard|content[-_ ]?safety|detector|nvclip|starcoder|inkling|cosmos[-_ ]?reason|ising[-_ ]?calibration|riva[-_ ]?translate)/i;

// NVIDIA's model list contains only IDs. Keep this provider on model IDs with
// documented tool/function calling until its catalog exposes capabilities.
const nvidiaAgentModels = new Set([
  'minimaxai/minimax-m3.1-flash',
  'mistralai/mistral-large-4-1t-a52b',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning',
  'nvidia/nemotron-3-ultra-550b-a55b',
  'nvidia/nemotron-3.5-bolt-e4b',
  'nvidia/nemotron-3.5-lightning-30b-a3b',
  'nvidia/nemotron-3.5-super-vl-120b-a12b',
  'stepfun-ai/step-5-preview',
  'z-ai/glm-5.3-flash',
]);

const knownToolModel = /(?:^|\/)(?:gpt-(?:3\.5|4(?:o|\.1)?|5)(?:[-./]|$)|o[1-9](?:[-./]|$)|claude-(?:3|4|sonnet|opus|haiku)(?:[-./]|$)|gemini-(?:1\.5|2|2\.5|3)(?:[-./]|$)|grok-[a-z0-9]|deepseek-(?:chat|reasoner|v[234])(?:[-./]|$)|qwen(?:[-./]|[0-9])|(?:meta-)?llama-3(?:\.[1-9])|mistral-(?:large|medium|small|nemo)|mixtral-|command-[ar](?:[-./]|$)|minimax|kimi-|moonshotai\/kimi|nemotron-|z-ai\/glm-|stepfun-ai\/step-)/i;

function declaredToolSupport(model) {
  const supportedParameters = Array.isArray(model?.supported_parameters)
    ? model.supported_parameters
    : Array.isArray(model?.supportedParameters) ? model.supportedParameters : null;
  if (supportedParameters) {
    return supportedParameters.some((parameter) => /^(?:tools?|tool_choice|function_call|functions)$/i.test(String(parameter)))
      ? 'supported'
      : 'unsupported';
  }
  const declared = model?.supportsTools ?? model?.tool_calling ?? model?.capabilities?.tools ?? model?.capabilities?.function_calling;
  if (declared === true || declared === 'supported') return 'supported';
  if (declared === false || declared === 'unsupported') return 'unsupported';
  return '';
}

export function modelToolSupport(id, providerId, metadata = {}) {
  const normalizedId = String(id || '').trim();
  if (!normalizedId || excludedAgentModel.test(normalizedId)) return 'unsupported';
  const declared = declaredToolSupport(metadata);
  if (declared) return declared;
  if (providerId === 'nvidia') return nvidiaAgentModels.has(normalizedId.toLowerCase()) ? 'supported' : 'unsupported';
  return knownToolModel.test(normalizedId) ? 'supported' : 'unknown';
}

export function isAgentModelCandidate(id, providerId, metadata = {}) {
  return modelToolSupport(id, providerId, metadata) !== 'unsupported';
}
