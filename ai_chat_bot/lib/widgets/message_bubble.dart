import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_markdown/flutter_markdown.dart';

import '../data/models.dart';

class MessageBubble extends StatelessWidget {
  const MessageBubble({
    super.key,
    required this.message,
    required this.onCopy,
    required this.onDelete,
    required this.onRegenerate,
    this.canRegenerate = false,
  });

  final ChatMessage message;
  final VoidCallback onCopy;
  final VoidCallback onDelete;
  final VoidCallback onRegenerate;
  final bool canRegenerate;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;
    final time = MaterialLocalizations.of(context)
        .formatTimeOfDay(TimeOfDay.fromDateTime(message.createdAt));

    if (message.isUser) {
      return Align(
        alignment: AlignmentDirectional.centerEnd,
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxWidth: MediaQuery.sizeOf(context).width * 0.86,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 11,
                ),
                decoration: BoxDecoration(
                  color: colorScheme.primary,
                  borderRadius: BorderRadius.only(
                    topLeft: const Radius.circular(20),
                    topRight: const Radius.circular(20),
                    bottomLeft: const Radius.circular(20),
                    bottomRight: const Radius.circular(6),
                  ),
                ),
                child: SelectableText(
                  message.content,
                  style: theme.textTheme.bodyLarge?.copyWith(
                    color: colorScheme.onPrimary,
                    height: 1.4,
                  ),
                ),
              ),
              const SizedBox(height: 3),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6),
                child: Text(time, style: theme.textTheme.labelSmall),
              ),
            ],
          ),
        ),
      );
    }

    return Align(
      alignment: AlignmentDirectional.centerStart,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          maxWidth: MediaQuery.sizeOf(context).width * 0.92,
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            CircleAvatar(
              radius: 16,
              backgroundColor: colorScheme.primaryContainer,
              child: Icon(
                Icons.auto_awesome,
                size: 17,
                color: colorScheme.onPrimaryContainer,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (message.content.isNotEmpty)
                    MarkdownBody(
                      data: message.content,
                      selectable: true,
                      onTapLink: (_, href, __) {
                        if (href != null) {
                          Clipboard.setData(ClipboardData(text: href));
                        }
                      },
                      styleSheet: MarkdownStyleSheet(
                        p: theme.textTheme.bodyLarge?.copyWith(height: 1.5),
                        strong: theme.textTheme.bodyLarge?.copyWith(
                          fontWeight: FontWeight.bold,
                        ),
                        code: theme.textTheme.bodyMedium?.copyWith(
                          fontFamily: 'monospace',
                          backgroundColor: colorScheme.surfaceContainerHighest,
                        ),
                        blockquote: theme.textTheme.bodyLarge,
                        listBullet: theme.textTheme.bodyLarge,
                      ),
                    ),
                  if (message.isStreaming && message.content.isEmpty)
                    _TypingDots(color: colorScheme.primary),
                  if (message.isStreaming && message.content.isNotEmpty)
                    _StreamingCursor(color: colorScheme.primary),
                  if (message.error != null) ...[
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: colorScheme.errorContainer,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.error_outline,
                            size: 18,
                            color: colorScheme.onErrorContainer,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              message.error ?? '',
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: colorScheme.onErrorContainer,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      Text(time, style: theme.textTheme.labelSmall),
                      const Spacer(),
                      _ActionButton(
                        icon: Icons.copy_all_outlined,
                        tooltip: 'Copy',
                        onPressed: message.content.isEmpty ? null : onCopy,
                      ),
                      if (canRegenerate && !message.isStreaming)
                        _ActionButton(
                          icon: Icons.refresh,
                          tooltip: 'Regenerate',
                          onPressed: onRegenerate,
                        ),
                      _ActionButton(
                        icon: Icons.delete_outline,
                        tooltip: 'Delete',
                        onPressed: onDelete,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    required this.icon,
    required this.tooltip,
    required this.onPressed,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      icon: Icon(icon, size: 18),
      iconSize: 18,
      padding: const EdgeInsets.all(4),
      constraints: const BoxConstraints.tightFor(width: 30, height: 30),
      tooltip: tooltip,
      onPressed: onPressed,
    );
  }
}

class _StreamingCursor extends StatelessWidget {
  const _StreamingCursor({required this.color});

  final Color color;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0.3, end: 1),
        duration: const Duration(milliseconds: 700),
        onEnd: () {},
        builder: (context, value, child) => Opacity(
          opacity: value,
          child: Container(
            width: 7,
            height: 16,
            margin: const EdgeInsets.only(top: 4),
            color: color,
          ),
        ),
      );
}

class _TypingDots extends StatelessWidget {
  const _TypingDots({required this.color});

  final Color color;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          children: List.generate(3, (index) {
            return TweenAnimationBuilder<double>(
              tween: Tween(begin: 0.3, end: 1),
              duration: Duration(milliseconds: 500 + index * 160),
              onEnd: () {},
              builder: (context, value, child) => Container(
                margin: const EdgeInsets.only(right: 5),
                width: 7,
                height: 7,
                decoration: BoxDecoration(
                  color: color.withValues(alpha: value),
                  shape: BoxShape.circle,
                ),
              ),
            );
          }),
        ),
      );
}
