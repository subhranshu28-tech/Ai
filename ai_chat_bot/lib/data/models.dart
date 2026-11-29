import 'dart:convert';
import 'dart:math';

enum MessageRole { user, assistant, system }

extension MessageRoleX on MessageRole {
  String get wireName => switch (this) {
        MessageRole.user => 'user',
        MessageRole.assistant => 'assistant',
        MessageRole.system => 'system',
      };

  static MessageRole fromWire(String value) => switch (value) {
        'user' => MessageRole.user,
        'assistant' => MessageRole.assistant,
        _ => MessageRole.system,
      };
}

String newId() {
  final random = Random();
  return '${DateTime.now().microsecondsSinceEpoch}_${random.nextInt(1 << 30)}';
}

class ChatMessage {
  ChatMessage({
    String? id,
    required this.role,
    required this.content,
    DateTime? createdAt,
    this.isStreaming = false,
    this.error,
  })  : id = id ?? newId(),
        createdAt = createdAt ?? DateTime.now();

  final String id;
  final MessageRole role;
  String content;
  final DateTime createdAt;
  bool isStreaming;
  String? error;

  bool get isUser => role == MessageRole.user;
  bool get isAssistant => role == MessageRole.assistant;

  ChatMessage copy() => ChatMessage(
        id: id,
        role: role,
        content: content,
        createdAt: createdAt,
        isStreaming: isStreaming,
        error: error,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'role': role.wireName,
        'content': content,
        'createdAt': createdAt.toIso8601String(),
      };

  factory ChatMessage.fromJson(Map<String, dynamic> json) => ChatMessage(
        id: (json['id'] as String?) ?? newId(),
        role: MessageRoleX.fromWire((json['role'] as String?) ?? 'assistant'),
        content: (json['content'] as String?) ?? '',
        createdAt: DateTime.tryParse((json['createdAt'] as String?) ?? '') ??
            DateTime.now(),
      );

  @override
  String toString() => 'ChatMessage(${role.wireName}, ${content.length} chars)';
}

class ChatThread {
  ChatThread({
    String? id,
    required this.title,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<ChatMessage>? messages,
    this.providerId,
    this.modelId,
  })  : id = id ?? newId(),
        createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now(),
        messages = messages ?? <ChatMessage>[];

  final String id;
  String title;
  final DateTime createdAt;
  DateTime updatedAt;
  List<ChatMessage> messages;
  String? providerId;
  String? modelId;

  int get messageCount => messages.length;

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'createdAt': createdAt.toIso8601String(),
        'updatedAt': updatedAt.toIso8601String(),
        'messages': messages.map((message) => message.toJson()).toList(),
        'providerId': providerId,
        'modelId': modelId,
      };

  factory ChatThread.fromJson(Map<String, dynamic> json) {
    final rawMessages = json['messages'];
    return ChatThread(
      id: (json['id'] as String?) ?? newId(),
      title: (json['title'] as String?) ?? 'New chat',
      createdAt: DateTime.tryParse((json['createdAt'] as String?) ?? '') ??
          DateTime.now(),
      updatedAt: DateTime.tryParse((json['updatedAt'] as String?) ?? '') ??
          DateTime.now(),
      messages: rawMessages is List
          ? rawMessages
              .whereType<Map<String, dynamic>>()
              .map(ChatMessage.fromJson)
              .toList()
          : <ChatMessage>[],
      providerId: json['providerId'] as String?,
      modelId: json['modelId'] as String?,
    );
  }

  static List<ChatThread> decodeList(String? raw) {
    if (raw == null || raw.isEmpty) return <ChatThread>[];
    try {
      final decoded = jsonDecode(raw);
      if (decoded is! List) return <ChatThread>[];
      return decoded
          .whereType<Map<String, dynamic>>()
          .map(ChatThread.fromJson)
          .toList();
    } on FormatException {
      return <ChatThread>[];
    }
  }

  static String encodeList(List<ChatThread> threads) =>
      jsonEncode(threads.map((thread) => thread.toJson()).toList());
}
