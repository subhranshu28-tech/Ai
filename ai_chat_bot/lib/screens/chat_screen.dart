import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../data/ai_config.dart';
import '../data/models.dart';
import '../providers/chat_controller.dart';
import '../providers/settings_controller.dart';
import '../widgets/chat_input.dart';
import '../widgets/empty_state.dart';
import '../widgets/message_bubble.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key, required this.onOpenDrawer});

  final VoidCallback onOpenDrawer;

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _inputController = TextEditingController();
  final _scrollController = ScrollController();
  int _lastContentHash = 0;

  @override
  void dispose() {
    _inputController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scrollController.hasClients) return;
      _scrollController.animateTo(
        _scrollController.position.maxScrollExtent,
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOut,
      );
    });
  }

  void _send(ChatController chat) {
    final text = _inputController.text;
    if (text.trim().isEmpty) return;
    _inputController.clear();
    chat.send(text);
    _scrollToBottom();
  }

  void _copy(String text, String label) {
    if (text.isEmpty) return;
    Clipboard.setData(ClipboardData(text: text));
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$label copied'),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  Future<void> _rename(ChatController chat, dynamic thread) async {
    final controller = TextEditingController(text: thread.title);
    final result = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Rename chat'),
        content: TextField(
          controller: controller,
          autofocus: true,
          decoration: const InputDecoration(labelText: 'Chat title'),
          onSubmitted: (value) => Navigator.pop(dialogContext, value),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, controller.text),
            child: const Text('Save'),
          ),
        ],
      ),
    );
    if (result != null && result.trim().isNotEmpty) {
      await chat.renameThread(thread.id, result);
    }
  }

  Future<bool> _confirm(String title, String message) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(title),
        content: Text(message),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Confirm'),
          ),
        ],
      ),
    );
    return result ?? false;
  }

  @override
  Widget build(BuildContext context) {
    return Consumer2<ChatController, SettingsController>(
      builder: (context, chat, settings, _) {
        final thread = chat.activeThread;
        final List<ChatMessage> messages = thread?.messages ?? <ChatMessage>[];
        final provider = providerById(
          thread?.providerId ?? settings.settings.providerId,
        );
        final modelId = thread?.modelId ??
            settings.settings.modelFor(
              provider.id,
              fallback: provider.defaultModel,
            );

        final hash = messages.fold<int>(
          0,
          (previous, message) => previous + message.content.length * 31,
        );
        if (hash != _lastContentHash) {
          _lastContentHash = hash;
          _scrollToBottom();
        }

        return Scaffold(
          appBar: AppBar(
            leading: IconButton(
              icon: const Icon(Icons.menu),
              tooltip: 'Open chat list',
              onPressed: widget.onOpenDrawer,
            ),
            title: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  thread?.title ?? 'New chat',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                Text(
                  '${provider.label} · $modelId',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                ),
              ],
            ),
            actions: [
              IconButton(
                icon: Icon(
                  chat.isSending
                      ? Icons.stop_circle_outlined
                      : Icons.add_comment_outlined,
                ),
                tooltip: chat.isSending ? 'Stop' : 'New chat',
                onPressed: () {
                  if (chat.isSending) {
                    chat.stop();
                  } else {
                    chat.createThread();
                  }
                },
              ),
              PopupMenuButton<String>(
                tooltip: 'Chat options',
                onSelected: (value) async {
                  if (thread == null) return;
                  switch (value) {
                    case 'rename':
                      await _rename(chat, thread);
                    case 'clear':
                      if (await _confirm(
                        'Clear chat?',
                        'All messages in this chat will be removed.',
                      )) {
                        await chat.clearThread(thread.id);
                      }
                    case 'export':
                      _copy(chat.exportThread(thread.id), 'Conversation');
                    case 'delete':
                      if (await _confirm(
                        'Delete chat?',
                        'This chat will be permanently removed.',
                      )) {
                        await chat.deleteThread(thread.id);
                      }
                  }
                },
                itemBuilder: (context) => const [
                  PopupMenuItem(
                    value: 'rename',
                    child: ListTile(
                      leading: Icon(Icons.edit_outlined),
                      title: Text('Rename'),
                      dense: true,
                    ),
                  ),
                  PopupMenuItem(
                    value: 'clear',
                    child: ListTile(
                      leading: Icon(Icons.cleaning_services_outlined),
                      title: Text('Clear messages'),
                      dense: true,
                    ),
                  ),
                  PopupMenuItem(
                    value: 'export',
                    child: ListTile(
                      leading: Icon(Icons.content_copy),
                      title: Text('Copy conversation'),
                      dense: true,
                    ),
                  ),
                  PopupMenuItem(
                    value: 'delete',
                    child: ListTile(
                      leading: Icon(Icons.delete_outline),
                      title: Text('Delete chat'),
                      dense: true,
                    ),
                  ),
                ],
              ),
            ],
          ),
          body: Column(
            children: [
              Expanded(
                child: messages.isEmpty
                    ? EmptyState(
                        onSuggestion: (prompt) {
                          _inputController.text = prompt;
                          _send(chat);
                        },
                        onOpenSettings: () =>
                            Navigator.of(context).pushNamed('/settings'),
                      )
                    : ListView.builder(
                        controller: _scrollController,
                        padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
                        itemCount: messages.length,
                        itemBuilder: (context, index) {
                          final message = messages[index];
                          final isLastAssistant = message.isAssistant &&
                              index == messages.length - 1;
                          return Padding(
                            padding: const EdgeInsets.only(bottom: 18),
                            child: MessageBubble(
                              message: message,
                              canRegenerate: isLastAssistant && !chat.isSending,
                              onCopy: () => _copy(message.content, 'Message'),
                              onDelete: () =>
                                  chat.deleteMessage(thread!.id, message.id),
                              onRegenerate: chat.regenerate,
                            ),
                          );
                        },
                      ),
              ),
              ChatInput(
                controller: _inputController,
                isSending: chat.isSending,
                onSend: () => _send(chat),
                onStop: chat.stop,
              ),
            ],
          ),
        );
      },
    );
  }
}
