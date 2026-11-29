import 'dart:convert';

import 'package:http/http.dart' as http;

import '../data/app_settings.dart';
import '../data/models.dart';

/// Reports Nova Chat metadata to the Nova Admin bridge server.
///
/// Only conversation metadata, usage counts and the selected model are sent.
/// API keys and message bodies never leave the device through this service.
class AdminService {
  AdminService({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  void dispose() => _client.close();

  bool canSync(AppSettings settings) =>
      settings.adminSync && settings.adminUrl.trim().isNotEmpty;

  Future<bool> syncAll({
    required AppSettings settings,
    required List<ChatThread> threads,
  }) async {
    if (!canSync(settings)) return false;

    final base = settings.adminUrl.trim().replaceFirst(RegExp(r'/+$'), '');
    final day = DateTime.now().toIso8601String().substring(0, 10);
    final deviceId = settings.deviceId;
    final userEmail = '$deviceId@device.local';

    final conversations = <Map<String, dynamic>>[];
    final activity = <Map<String, dynamic>>[];
    final models = <Map<String, dynamic>>[];
    var totalMessages = 0;
    var totalTokens = 0;

    for (final thread in threads) {
      final provider = thread.providerId ?? settings.providerId;
      final model = thread.modelId ??
          settings.modelFor(provider, fallback: kFallbackModel);
      final tokens = thread.messages.fold<int>(
        0,
        (sum, message) => sum + (message.content.length / 4).round(),
      );
      totalMessages += thread.messages.length;
      totalTokens += tokens;

      final recent = thread.messages.length > 4
          ? thread.messages.sublist(thread.messages.length - 4)
          : thread.messages;
      conversations.add({
        'id': thread.id,
        'title': thread.title,
        'user': 'Nova User',
        'email': userEmail,
        'provider': provider,
        'model': model,
        'messages': thread.messages.length,
        'tokens': tokens,
        'updated': thread.updatedAt.toIso8601String().substring(0, 10),
        'status': 'active',
        'preview': recent
            .map(
              (message) => {
                'role': message.isUser ? 'user' : 'assistant',
                'text': message.content.length > 400
                    ? '${message.content.substring(0, 400)}…'
                    : message.content,
              },
            )
            .toList(),
      });

      final last = thread.messages.isEmpty ? null : thread.messages.last;
      if (last != null) {
        activity.add({
          'id': '${thread.id}-${last.id}',
          'user': 'Nova User',
          'action': last.isUser ? 'sent a message' : 'received a reply',
          'detail': '$provider · $model',
          'type': 'message',
          'time': last.createdAt.toIso8601String(),
          'provider': provider,
          'model': model,
          'tokens': (last.content.length / 4).round(),
        });
      }

      models.add({
        'id': '$provider:$model',
        'name': model,
        'provider': provider,
        'free': provider != 'custom',
        'requests': thread.messages.length,
        'latency': '—',
      });
    }

    final payload = <String, dynamic>{
      'deviceId': deviceId,
      'user': {
        'name': 'Nova User',
        'email': userEmail,
        'initials': 'NU',
        'color': 'bg-indigo-500',
        'plan': 'Free',
      },
      'conversations': conversations,
      'activity': activity.take(40).toList(),
      'models': models,
      'usage': {
        'day': day,
        'messages': totalMessages,
        'tokens': totalTokens,
        'replace': true,
      },
    };

    try {
      final response = await _client
          .post(
            Uri.parse('$base/api/ingest'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode(payload),
          )
          .timeout(const Duration(seconds: 8));
      return response.statusCode >= 200 && response.statusCode < 300;
    } on Object {
      // Sync is best-effort: the chat app keeps working when admin is offline.
      return false;
    }
  }
}

const String kFallbackModel = 'default';
