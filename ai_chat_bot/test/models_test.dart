import 'package:flutter_test/flutter_test.dart';
import 'package:ai_chat_bot/data/app_settings.dart';
import 'package:ai_chat_bot/data/models.dart';

void main() {
  test('chat thread survives a JSON round trip', () {
    final thread = ChatThread(
      title: 'Test chat',
      messages: [
        ChatMessage(role: MessageRole.user, content: 'Hello'),
        ChatMessage(role: MessageRole.assistant, content: '**Hi!**'),
      ],
    );

    final restored = ChatThread.fromJson(
      // ignore: avoid_dynamic_calls
      (ChatThread.decodeList(ChatThread.encodeList([thread])).single).toJson(),
    );

    expect(restored.title, 'Test chat');
    expect(restored.messages.length, 2);
    expect(restored.messages.first.content, 'Hello');
    expect(restored.messages.last.role, MessageRole.assistant);
  });

  test('settings fall back to defaults for invalid JSON', () {
    final settings = AppSettings.decode('{not json');
    expect(settings.providerId, 'pollinations');
    expect(settings.streaming, isTrue);
  });
}
