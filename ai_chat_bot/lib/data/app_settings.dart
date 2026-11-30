import 'dart:convert';

import 'package:material_ui/material_ui.dart';

import 'ai_config.dart';

class AppSettings {
  AppSettings({
    this.providerId = 'pollinations',
    Map<String, String>? apiKeys,
    this.customBaseUrl = 'https://api.openai.com/v1',
    Map<String, String>? selectedModels,
    this.systemPrompt =
        'You are Nova, a helpful, friendly and concise AI assistant. '
            'Use Markdown when it makes your answer clearer.',
    this.temperature = 0.7,
    this.maxTokens = 2048,
    this.streaming = true,
    this.freeModelsOnly = true,
    this.themeMode = ThemeMode.system,
    this.adminUrl = 'https://nova-server-fnzu.onrender.com',
    this.adminSync = true,
    String? deviceId,
  })  : apiKeys = apiKeys ?? <String, String>{},
        selectedModels = selectedModels ?? <String, String>{},
        deviceId = deviceId ?? 'dev-${DateTime.now().microsecondsSinceEpoch}';

  String providerId;
  Map<String, String> apiKeys;
  String customBaseUrl;
  Map<String, String> selectedModels;
  String systemPrompt;
  double temperature;
  int maxTokens;
  bool streaming;
  bool freeModelsOnly;
  ThemeMode themeMode;
  String adminUrl;
  bool adminSync;
  final String deviceId;

  String apiKeyFor(String providerId) => apiKeys[providerId] ?? '';

  String modelFor(String providerId, {required String fallback}) =>
      selectedModels[providerId] ?? fallback;

  AppSettings copyWith({
    String? providerId,
    Map<String, String>? apiKeys,
    String? customBaseUrl,
    Map<String, String>? selectedModels,
    String? systemPrompt,
    double? temperature,
    int? maxTokens,
    bool? streaming,
    bool? freeModelsOnly,
    ThemeMode? themeMode,
    String? adminUrl,
    bool? adminSync,
    String? deviceId,
  }) =>
      AppSettings(
        providerId: providerId ?? this.providerId,
        apiKeys: apiKeys ?? Map<String, String>.from(this.apiKeys),
        customBaseUrl: customBaseUrl ?? this.customBaseUrl,
        selectedModels:
            selectedModels ?? Map<String, String>.from(this.selectedModels),
        systemPrompt: systemPrompt ?? this.systemPrompt,
        temperature: temperature ?? this.temperature,
        maxTokens: maxTokens ?? this.maxTokens,
        streaming: streaming ?? this.streaming,
        freeModelsOnly: freeModelsOnly ?? this.freeModelsOnly,
        themeMode: themeMode ?? this.themeMode,
        adminUrl: adminUrl ?? this.adminUrl,
        adminSync: adminSync ?? this.adminSync,
        deviceId: deviceId,
      );

  Map<String, dynamic> toJson() => {
        'providerId': providerId,
        'apiKeys': apiKeys,
        'customBaseUrl': customBaseUrl,
        'selectedModels': selectedModels,
        'systemPrompt': systemPrompt,
        'temperature': temperature,
        'maxTokens': maxTokens,
        'streaming': streaming,
        'freeModelsOnly': freeModelsOnly,
        'themeMode': themeMode.name,
        'adminUrl': adminUrl,
        'adminSync': adminSync,
        'deviceId': deviceId,
      };

  factory AppSettings.fromJson(Map<String, dynamic> json) {
    final keys = json['apiKeys'];
    final models = json['selectedModels'];
    return AppSettings(
      providerId: (json['providerId'] as String?) ?? 'pollinations',
      apiKeys: keys is Map
          ? keys.map((key, value) => MapEntry(key.toString(), value.toString()))
          : <String, String>{},
      customBaseUrl:
          (json['customBaseUrl'] as String?) ?? 'https://api.openai.com/v1',
      selectedModels: models is Map
          ? models.map(
              (key, value) => MapEntry(key.toString(), value.toString()),
            )
          : <String, String>{},
      systemPrompt: (json['systemPrompt'] as String?) ??
          'You are Nova, a helpful, friendly and concise AI assistant.',
      temperature: (json['temperature'] as num?)?.toDouble() ?? 0.7,
      maxTokens: (json['maxTokens'] as num?)?.toInt() ?? 2048,
      streaming: (json['streaming'] as bool?) ?? true,
      freeModelsOnly: (json['freeModelsOnly'] as bool?) ?? true,
      themeMode: ThemeMode.values.firstWhere(
        (mode) => mode.name == json['themeMode'],
        orElse: () => ThemeMode.system,
      ),
      adminUrl: (json['adminUrl'] as String?) ??
          'https://nova-server-fnzu.onrender.com',
      adminSync: (json['adminSync'] as bool?) ?? true,
      deviceId: json['deviceId'] as String?,
    );
  }

  static AppSettings decode(String? raw) {
    if (raw == null || raw.isEmpty) return AppSettings();
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map<String, dynamic>) return AppSettings.fromJson(decoded);
    } on FormatException {
      // Fall through to defaults.
    }
    return AppSettings();
  }

  static String encode(AppSettings settings) => jsonEncode(settings.toJson());

  AiConfig toAiConfig(String providerId, String model) => AiConfig(
        providerId: providerId,
        apiKey: apiKeyFor(providerId),
        baseUrl: customBaseUrl,
        model: model,
        systemPrompt: systemPrompt,
        temperature: temperature,
        maxTokens: maxTokens,
        streaming: streaming,
        freeModelsOnly: freeModelsOnly,
      );
}
