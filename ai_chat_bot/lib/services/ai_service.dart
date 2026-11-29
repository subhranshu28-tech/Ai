import 'dart:convert';

import 'package:http/http.dart' as http;

import '../data/ai_config.dart';
import '../data/models.dart';

class AiException implements Exception {
  const AiException(this.message);

  final String message;

  @override
  String toString() => message;
}

/// Talks to several AI providers through one interface.
///
/// OpenAI-compatible providers (Pollinations, OpenRouter, custom endpoints)
/// use `/chat/completions`; Gemini uses its native generateContent API.
class AiService {
  AiService({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  static const String _openRouterChat =
      'https://openrouter.ai/api/v1/chat/completions';
  static const String _openRouterModels = 'https://openrouter.ai/api/v1/models';
  static const String _pollinationsChat = 'https://text.pollinations.ai/openai';
  static const String _pollinationsModels =
      'https://text.pollinations.ai/models';
  static const String _geminiBase =
      'https://generativelanguage.googleapis.com/v1beta/models';

  static const List<AiModel> _fallbackGeminiModels = [
    AiModel(id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash', isFree: true),
    AiModel(
      id: 'gemini-2.5-flash-lite',
      label: 'Gemini 2.5 Flash Lite',
      isFree: true,
    ),
    AiModel(id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro', isFree: true),
    AiModel(id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', isFree: true),
  ];

  static const List<AiModel> _fallbackCustomModels = [
    AiModel(id: 'gpt-4o-mini', label: 'gpt-4o-mini'),
    AiModel(id: 'gpt-4o', label: 'gpt-4o'),
    AiModel(id: 'gpt-4.1-mini', label: 'gpt-4.1-mini'),
    AiModel(id: 'deepseek-chat', label: 'deepseek-chat'),
    AiModel(id: 'qwen-plus', label: 'qwen-plus'),
  ];

  void dispose() => _client.close();

  /// Fetch the model catalog for the selected provider.
  ///
  /// Falls back to a small curated list when a provider has no public catalog
  /// or the API key is missing, so the model picker is never empty.
  Future<List<AiModel>> fetchModels(AiConfig config) async {
    switch (config.providerId) {
      case 'pollinations':
        return _fetchPollinationsModels();
      case 'openrouter':
        return _fetchOpenRouterModels(config.freeModelsOnly);
      case 'gemini':
        return _fetchGeminiModels(config.apiKey);
      case 'custom':
        return _fetchCustomModels(config);
      default:
        return _fetchOpenRouterModels(config.freeModelsOnly);
    }
  }

  Future<List<AiModel>> _fetchPollinationsModels() async {
    try {
      final response = await _client.get(Uri.parse(_pollinationsModels));
      if (response.statusCode != 200) return const [];
      final decoded = jsonDecode(response.body);
      if (decoded is! List) return const [];
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(
            (item) => AiModel(
              id: (item['name'] as String?) ?? '',
              label: (item['name'] as String?) ?? 'Unknown model',
              description: item['description'] as String?,
              isFree: true,
            ),
          )
          .where((model) => model.id.isNotEmpty)
          .toList();
    } on Object {
      return const <AiModel>[];
    }
  }

  Future<List<AiModel>> _fetchOpenRouterModels(bool freeOnly) async {
    final uri = Uri.parse(_openRouterModels).replace(
      queryParameters: {
        'endpoints': '/api/v1/chat/completions',
        if (freeOnly) 'max_price': '0',
      },
    );
    final response = await _client.get(uri);
    if (response.statusCode != 200) {
      throw AiException(_errorFromResponse(response));
    }
    final decoded = jsonDecode(response.body);
    final data = decoded is Map ? decoded['data'] : null;
    if (data is! List) {
      throw const AiException('Unexpected model list response.');
    }

    final models = <AiModel>[];
    for (final entry in data) {
      if (entry is! Map<String, dynamic>) continue;
      final id = (entry['id'] as String?) ?? '';
      if (id.isEmpty) continue;
      final free = id.endsWith(':free');
      if (freeOnly && !free) continue;
      models.add(
        AiModel(
          id: id,
          label: (entry['name'] as String?) ?? id,
          description: entry['description'] as String?,
          isFree: free,
        ),
      );
    }
    models.sort((a, b) => a.label.compareTo(b.label));
    return models;
  }

  Future<List<AiModel>> _fetchGeminiModels(String apiKey) async {
    if (apiKey.trim().isEmpty) return _fallbackGeminiModels;
    final uri =
        Uri.parse(_geminiBase).replace(queryParameters: {'key': apiKey.trim()});
    try {
      final response = await _client.get(uri);
      if (response.statusCode != 200) return _fallbackGeminiModels;
      final decoded = jsonDecode(response.body);
      final rawModels = decoded is Map ? decoded['models'] : null;
      if (rawModels is! List) return _fallbackGeminiModels;
      final models = <AiModel>[];
      for (final entry in rawModels) {
        if (entry is! Map<String, dynamic>) continue;
        final methods = entry['supportedGenerationMethods'];
        if (methods is! List || !methods.contains('generateContent')) continue;
        final rawId = (entry['name'] as String?) ?? '';
        if (!rawId.startsWith('models/')) continue;
        final id = rawId.substring('models/'.length);
        models.add(
          AiModel(
            id: id,
            label: (entry['displayName'] as String?) ?? id,
            description: entry['description'] as String?,
            isFree: true,
          ),
        );
      }
      return models.isEmpty ? _fallbackGeminiModels : models;
    } on Object {
      return _fallbackGeminiModels;
    }
  }

  Future<List<AiModel>> _fetchCustomModels(AiConfig config) async {
    if (config.apiKey.trim().isEmpty && config.baseUrl.trim().isEmpty) {
      return _fallbackCustomModels;
    }
    final base = config.baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
    final uri = Uri.parse('$base/models');
    try {
      final response = await _client.get(uri, headers: _headers(config));
      if (response.statusCode != 200) return _fallbackCustomModels;
      final decoded = jsonDecode(response.body);
      final data = decoded is Map ? decoded['data'] : decoded;
      if (data is! List) return _fallbackCustomModels;
      final models = data
          .whereType<Map<String, dynamic>>()
          .map(
            (entry) => AiModel(
              id: (entry['id'] as String?) ?? '',
              label: (entry['id'] as String?) ?? 'Unknown model',
              description: entry['description'] as String?,
            ),
          )
          .where((model) => model.id.isNotEmpty)
          .toList();
      return models.isEmpty ? _fallbackCustomModels : models;
    } on Object {
      return _fallbackCustomModels;
    }
  }

  /// Send a conversation and return the complete reply at once.
  Future<String> complete(AiConfig config, List<ChatMessage> history) async {
    final uri = _chatUri(config, stream: false);
    final response = await _client.post(
      uri,
      headers: _headers(config),
      body: jsonEncode(_body(config, history, stream: false)),
    );
    if (response.statusCode >= 400) {
      throw AiException(_errorFromResponse(response));
    }
    final decoded = jsonDecode(response.body);
    if (decoded is! Map<String, dynamic>) {
      throw const AiException('Unexpected response from the AI provider.');
    }
    final error = decoded['error'];
    if (error != null) throw AiException(_errorMessage(error));
    final text = config.providerId == 'gemini'
        ? _geminiText(decoded)
        : _openAiFullText(decoded);
    if (text.isEmpty) {
      throw const AiException('The model returned an empty response.');
    }
    return text;
  }

  /// Send a conversation and stream the reply token by token.
  Stream<String> stream(AiConfig config, List<ChatMessage> history) async* {
    final uri = _chatUri(config, stream: true);
    final request = http.Request('POST', uri)
      ..headers.addAll(_headers(config))
      ..body = jsonEncode(_body(config, history, stream: true));

    final response = await _client.send(request);
    if (response.statusCode >= 400) {
      final body = await response.stream.bytesToString();
      throw AiException(_errorFromStatus(response.statusCode, body));
    }

    final extract =
        config.providerId == 'gemini' ? _geminiText : _openAiStreamText;
    final lines =
        response.stream.transform(utf8.decoder).transform(const LineSplitter());

    await for (final line in lines) {
      final trimmed = line.trim();
      if (trimmed.isEmpty || !trimmed.startsWith('data:')) continue;
      final payload = trimmed.substring(5).trim();
      if (payload.isEmpty || payload == '[DONE]') continue;
      final Map<String, dynamic> decoded;
      try {
        decoded = jsonDecode(payload) as Map<String, dynamic>;
      } on FormatException {
        continue;
      }
      final error = decoded['error'];
      if (error != null) throw AiException(_errorMessage(error));
      final text = extract(decoded);
      if (text.isNotEmpty) yield text;
    }
  }

  Uri _chatUri(AiConfig config, {required bool stream}) {
    switch (config.providerId) {
      case 'pollinations':
        return Uri.parse(_pollinationsChat);
      case 'gemini':
        final key = config.apiKey.trim();
        final model = config.model.trim().isEmpty
            ? kProviders.firstWhere((p) => p.id == 'gemini').defaultModel
            : config.model.trim();
        final action = stream ? ':streamGenerateContent' : ':generateContent';
        return Uri.parse('$_geminiBase/${Uri.encodeComponent(model)}$action')
            .replace(queryParameters: {'key': key, if (stream) 'alt': 'sse'});
      case 'openrouter':
        return Uri.parse(_openRouterChat);
      default:
        final base = config.baseUrl.trim().replaceAll(RegExp(r'/+$'), '');
        return Uri.parse('$base/chat/completions');
    }
  }

  Map<String, String> _headers(AiConfig config) {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    final key = config.apiKey.trim();
    switch (config.providerId) {
      case 'openrouter':
        headers['Authorization'] = 'Bearer $key';
        headers['HTTP-Referer'] = 'https://github.com/ai-chat-bot-flutter';
        headers['X-Title'] = 'Nova Chat';
      case 'pollinations':
      case 'custom':
        if (key.isNotEmpty) headers['Authorization'] = 'Bearer $key';
      case 'gemini':
        break;
    }
    return headers;
  }

  Map<String, dynamic> _body(
    AiConfig config,
    List<ChatMessage> history, {
    required bool stream,
  }) {
    if (config.providerId == 'gemini') return _geminiBody(config, history);

    final messages = <Map<String, dynamic>>[];
    final system = config.systemPrompt.trim();
    if (system.isNotEmpty) {
      messages.add({'role': 'system', 'content': system});
    }
    for (final message in history) {
      if (message.content.trim().isEmpty ||
          message.role == MessageRole.system) {
        continue;
      }
      messages.add({
        'role': message.isUser ? 'user' : 'assistant',
        'content': message.content,
      });
    }
    return {
      'model': config.model,
      'messages': messages,
      'temperature': config.temperature,
      'max_tokens': config.maxTokens,
      if (stream) 'stream': true,
    };
  }

  Map<String, dynamic> _geminiBody(AiConfig config, List<ChatMessage> history) {
    final contents = <Map<String, dynamic>>[];
    for (final message in history) {
      if (message.content.trim().isEmpty ||
          message.role == MessageRole.system) {
        continue;
      }
      contents.add({
        'role': message.isUser ? 'user' : 'model',
        'parts': [
          {'text': message.content},
        ],
      });
    }
    final system = config.systemPrompt.trim();
    return {
      if (system.isNotEmpty)
        'systemInstruction': {
          'parts': [
            {'text': system},
          ],
        },
      'contents': contents,
      'generationConfig': {
        'temperature': config.temperature,
        'maxOutputTokens': config.maxTokens,
      },
    };
  }

  static String _openAiStreamText(Map<String, dynamic> decoded) {
    final choices = decoded['choices'];
    if (choices is List && choices.isNotEmpty && choices.first is Map) {
      final choice = choices.first as Map;
      final delta = choice['delta'];
      if (delta is Map) {
        final content = delta['content'];
        if (content is String) return content;
      }
      final text = choice['text'];
      if (text is String) return text;
    }
    return '';
  }

  static String _openAiFullText(Map<String, dynamic> decoded) {
    final choices = decoded['choices'];
    if (choices is List && choices.isNotEmpty && choices.first is Map) {
      final choice = choices.first as Map;
      final message = choice['message'];
      if (message is Map) {
        final content = message['content'];
        if (content is String) return content;
      }
      final text = choice['text'];
      if (text is String) return text;
    }
    return '';
  }

  static String _geminiText(Map<String, dynamic> decoded) {
    final candidates = decoded['candidates'];
    if (candidates is List &&
        candidates.isNotEmpty &&
        candidates.first is Map) {
      final content = (candidates.first as Map)['content'];
      if (content is Map) {
        final parts = content['parts'];
        if (parts is List) {
          return parts
              .whereType<Map>()
              .map((part) => part['text'])
              .whereType<String>()
              .join();
        }
      }
    }
    return '';
  }

  static String _errorFromResponse(http.Response response) =>
      _errorFromStatus(response.statusCode, response.body);

  static String _errorFromStatus(int status, String body) {
    var detail = body.trim();
    try {
      final decoded = jsonDecode(detail);
      if (decoded is Map) detail = _errorMessage(decoded['error'] ?? decoded);
    } on FormatException {
      // Keep the raw body.
    }
    if (detail.isEmpty) detail = 'No details returned';
    if (detail.length > 260) detail = '${detail.substring(0, 260)}…';
    return 'HTTP $status: $detail';
  }

  static String _errorMessage(Object? error) {
    if (error == null) return 'Unknown error';
    if (error is String) return error;
    if (error is Map) {
      final message = error['message'] ?? error['error'] ?? error['details'];
      if (message != null) return _errorMessage(message);
      return error.toString();
    }
    return error.toString();
  }
}
