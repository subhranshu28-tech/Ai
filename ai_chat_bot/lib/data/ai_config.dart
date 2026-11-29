class AiConfig {
  const AiConfig({
    required this.providerId,
    required this.apiKey,
    required this.baseUrl,
    required this.model,
    required this.systemPrompt,
    required this.temperature,
    required this.maxTokens,
    required this.streaming,
    required this.freeModelsOnly,
  });

  final String providerId;
  final String apiKey;
  final String baseUrl;
  final String model;
  final String systemPrompt;
  final double temperature;
  final int maxTokens;
  final bool streaming;
  final bool freeModelsOnly;
}

class ProviderInfo {
  const ProviderInfo({
    required this.id,
    required this.label,
    required this.description,
    required this.defaultModel,
    required this.requiresKey,
    required this.keyHint,
    required this.docsUrl,
    required this.supportsModelFetch,
  });

  final String id;
  final String label;
  final String description;
  final String defaultModel;
  final bool requiresKey;
  final String keyHint;
  final String docsUrl;
  final bool supportsModelFetch;
}

const List<ProviderInfo> kProviders = [
  ProviderInfo(
    id: 'pollinations',
    label: 'Pollinations',
    description:
        'Free models with no signup or API key. Best for trying the app.',
    defaultModel: 'openai-fast',
    requiresKey: false,
    keyHint: 'Optional API key (anonymous access works)',
    docsUrl: 'https://pollinations.ai',
    supportsModelFetch: true,
  ),
  ProviderInfo(
    id: 'openrouter',
    label: 'OpenRouter',
    description: 'Hundreds of models, including many free ":free" variants.',
    defaultModel: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    requiresKey: true,
    keyHint: 'sk-or-v1-… (free key from openrouter.ai)',
    docsUrl: 'https://openrouter.ai/keys',
    supportsModelFetch: true,
  ),
  ProviderInfo(
    id: 'gemini',
    label: 'Google Gemini',
    description: 'Google’s Gemini models via the free Gemini API tier.',
    defaultModel: 'gemini-2.5-flash',
    requiresKey: true,
    keyHint: 'AIza… (free key from Google AI Studio)',
    docsUrl: 'https://aistudio.google.com/app/apikey',
    supportsModelFetch: true,
  ),
  ProviderInfo(
    id: 'custom',
    label: 'Custom endpoint',
    description: 'Any OpenAI-compatible chat completions endpoint.',
    defaultModel: 'gpt-4o-mini',
    requiresKey: false,
    keyHint: 'Optional bearer token',
    docsUrl: '',
    supportsModelFetch: true,
  ),
];

ProviderInfo providerById(String id) => kProviders.firstWhere(
      (provider) => provider.id == id,
      orElse: () => kProviders.first,
    );

class AiModel {
  const AiModel({
    required this.id,
    required this.label,
    this.description,
    this.isFree = false,
  });

  final String id;
  final String label;
  final String? description;
  final bool isFree;

  @override
  bool operator ==(Object other) =>
      other is AiModel && other.id == id && other.label == label;

  @override
  int get hashCode => Object.hash(id, label);
}
