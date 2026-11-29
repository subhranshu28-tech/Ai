import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/ai_config.dart';
import '../data/models.dart';
import '../services/admin_service.dart';
import '../services/ai_service.dart';
import 'settings_controller.dart';

class ChatController extends ChangeNotifier {
  ChatController({
    required SharedPreferences prefs,
    required SettingsController settings,
    required AiService aiService,
    required AdminService adminService,
  })  : _prefs = prefs,
        _settings = settings,
        _aiService = aiService,
        _adminService = adminService {
    threads = ChatThread.decodeList(_prefs.getString(_threadsKey));
    _activeThreadId = _prefs.getString(_activeKey);
    if (threads.isEmpty) {
      _addThread(ChatThread(title: 'New chat'));
    } else if (!threads.any((thread) => thread.id == _activeThreadId)) {
      _activeThreadId = threads.first.id;
    }
  }

  static const String _threadsKey = 'nova.threads.v1';
  static const String _activeKey = 'nova.active_thread.v1';

  final SharedPreferences _prefs;
  final SettingsController _settings;
  final AiService _aiService;
  final AdminService _adminService;

  late List<ChatThread> threads;
  String? _activeThreadId;
  bool isSending = false;
  bool _stopRequested = false;

  ChatThread? get activeThread => threads.isEmpty
      ? null
      : threads.firstWhere(
          (thread) => thread.id == _activeThreadId,
          orElse: () => threads.first,
        );

  String? get activeThreadId => _activeThreadId;

  bool get canStop => isSending;

  /// Create a new conversation and make it active.
  ChatThread createThread() {
    final thread = ChatThread(title: 'New chat');
    _addThread(thread);
    _persist();
    notifyListeners();
    return thread;
  }

  void selectThread(String id) {
    if (_activeThreadId == id) return;
    _activeThreadId = id;
    _prefs.setString(_activeKey, id);
    notifyListeners();
  }

  Future<void> renameThread(String id, String title) async {
    final thread = _threadById(id);
    if (thread == null) return;
    final clean = title.trim();
    if (clean.isEmpty) return;
    thread.title = clean;
    thread.updatedAt = DateTime.now();
    await _persist();
    notifyListeners();
  }

  Future<void> deleteThread(String id) async {
    threads.removeWhere((thread) => thread.id == id);
    if (threads.isEmpty) {
      threads.add(ChatThread(title: 'New chat'));
    }
    if (_activeThreadId == id || !threads.any((t) => t.id == _activeThreadId)) {
      _activeThreadId = threads.first.id;
    }
    await _persist();
    notifyListeners();
  }

  Future<void> clearThread(String id) async {
    final thread = _threadById(id);
    if (thread == null) return;
    thread.messages.clear();
    thread.updatedAt = DateTime.now();
    await _persist();
    notifyListeners();
  }

  Future<void> clearAllThreads() async {
    threads = [ChatThread(title: 'New chat')];
    _activeThreadId = threads.first.id;
    await _persist();
    notifyListeners();
  }

  Future<void> deleteMessage(String threadId, String messageId) async {
    final thread = _threadById(threadId);
    if (thread == null) return;
    thread.messages.removeWhere((message) => message.id == messageId);
    thread.updatedAt = DateTime.now();
    await _persist();
    notifyListeners();
  }

  /// Send a new user message and generate a reply in the active thread.
  Future<void> send(String text) async {
    final prompt = text.trim();
    if (prompt.isEmpty || isSending) return;

    final thread = activeThread ?? createThread();
    thread.messages.add(ChatMessage(role: MessageRole.user, content: prompt));
    thread.updatedAt = DateTime.now();
    if (thread.messages.where((message) => message.isUser).length == 1) {
      thread.title = _titleFor(prompt);
    }
    await _runReply(thread);
  }

  /// Regenerate the last assistant answer.
  Future<void> regenerate() async {
    if (isSending) return;
    final thread = activeThread;
    if (thread == null) return;
    final lastUserIndex = thread.messages.lastIndexWhere(
      (message) => message.isUser,
    );
    if (lastUserIndex < 0) return;
    while (thread.messages.length > lastUserIndex + 1) {
      thread.messages.removeLast();
    }
    await _runReply(thread);
  }

  /// Ask the active stream to stop. Already generated text is kept.
  void stop() {
    if (!isSending) return;
    _stopRequested = true;
    notifyListeners();
  }

  String exportThread(String id) {
    final thread = _threadById(id);
    if (thread == null) return '';
    final buffer = StringBuffer('${thread.title}\n\n');
    for (final message in thread.messages) {
      final name = message.isUser ? 'You' : 'Nova';
      buffer.writeln('$name:\n${message.content}\n');
    }
    return buffer.toString().trim();
  }

  Future<void> _runReply(ChatThread thread) async {
    final history = thread.messages.map((message) => message.copy()).toList();
    final reply = ChatMessage(
      role: MessageRole.assistant,
      content: '',
      isStreaming: true,
    );
    thread.messages.add(reply);

    final snapshot = _settings.settings;
    final providerId = snapshot.providerId;
    final model = snapshot.modelFor(
      providerId,
      fallback: providerById(providerId).defaultModel,
    );
    thread.providerId = providerId;
    thread.modelId = model;
    final config = snapshot.toAiConfig(providerId, model);

    isSending = true;
    _stopRequested = false;
    notifyListeners();

    try {
      if (config.streaming) {
        await for (final chunk in _aiService.stream(config, history)) {
          if (_stopRequested) break;
          reply.content += chunk;
          notifyListeners();
        }
      } else {
        reply.content = await _aiService.complete(config, history);
      }
      if (reply.content.trim().isEmpty && !_stopRequested) {
        reply.content = '(The model returned no text.)';
      }
    } catch (error) {
      reply.error = error.toString();
    } finally {
      if (_stopRequested) {
        final suffix = '_(stopped)_';
        reply.content = reply.content.trim().isEmpty
            ? suffix
            : '${reply.content.trimRight()}\n\n$suffix';
      }
      reply.isStreaming = false;
      thread.updatedAt = DateTime.now();
      isSending = false;
      _stopRequested = false;
      await _persist();
      notifyListeners();
    }
  }

  ChatThread? _threadById(String id) {
    for (final thread in threads) {
      if (thread.id == id) return thread;
    }
    return null;
  }

  void _addThread(ChatThread thread) {
    threads.insert(0, thread);
    _activeThreadId = thread.id;
  }

  /// Send the current chat metadata to Nova Admin. Safe to call offline.
  Future<bool> syncNow() => _adminService.syncAll(
        settings: _settings.settings,
        threads: threads,
      );

  Future<void> _persist() async {
    await _prefs.setString(_threadsKey, ChatThread.encodeList(threads));
    await _prefs.setString(_activeKey, _activeThreadId ?? '');
    // Best-effort, non-blocking sync. Chat continues when admin is offline.
    unawaited(syncNow().catchError((_) => false));
  }

  String _titleFor(String text) {
    final singleLine = text.replaceAll(RegExp(r'\s+'), ' ').trim();
    if (singleLine.length <= 42) return singleLine;
    return '${singleLine.substring(0, 42).trimRight()}…';
  }
}
