import 'package:material_ui/material_ui.dart';

class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.onSuggestion,
    required this.onOpenSettings,
  });

  final ValueChanged<String> onSuggestion;
  final VoidCallback onOpenSettings;

  static const List<_Suggestion> _suggestions = [
    _Suggestion(
      icon: Icons.edit_note,
      title: 'Write',
      subtitle: 'Draft an email or a short story',
      prompt:
          'Write a short, friendly email thanking a colleague for their help.',
    ),
    _Suggestion(
      icon: Icons.lightbulb_outline,
      title: 'Explain',
      subtitle: 'Break down a tricky idea',
      prompt: 'Explain how neural networks learn, using a simple analogy.',
    ),
    _Suggestion(
      icon: Icons.code,
      title: 'Code',
      subtitle: 'Get help with a bug or a snippet',
      prompt:
          'Write a Flutter widget that shows a loading spinner with an error retry state.',
    ),
    _Suggestion(
      icon: Icons.translate,
      title: 'Translate',
      subtitle: 'Translate and explain nuance',
      prompt:
          'Translate "It’s not rocket science" into Spanish and explain the tone.',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colorScheme = theme.colorScheme;

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 32, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: colorScheme.primaryContainer,
              ),
              child: Icon(
                Icons.auto_awesome,
                size: 34,
                color: colorScheme.onPrimaryContainer,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'What can I help with?',
              style: theme.textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w600,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 8),
            Text(
              'Ask anything, or pick a suggestion below.',
              style: theme.textTheme.bodyMedium?.copyWith(
                color: colorScheme.onSurfaceVariant,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 28),
            LayoutBuilder(
              builder: (context, constraints) {
                final crossAxisCount = constraints.maxWidth > 640 ? 4 : 2;
                return GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: crossAxisCount,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: crossAxisCount == 4 ? 1.25 : 1.05,
                  ),
                  itemCount: _suggestions.length,
                  itemBuilder: (context, index) {
                    final suggestion = _suggestions[index];
                    return OutlinedButton(
                      onPressed: () => onSuggestion(suggestion.prompt),
                      style: OutlinedButton.styleFrom(
                        alignment: AlignmentDirectional.topStart,
                        padding: const EdgeInsets.all(14),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(suggestion.icon, size: 20),
                          const Spacer(),
                          Text(
                            suggestion.title,
                            style: theme.textTheme.titleSmall,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            suggestion.subtitle,
                            maxLines: 2,
                            style: theme.textTheme.bodySmall?.copyWith(
                              color: colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                );
              },
            ),
            const SizedBox(height: 20),
            TextButton.icon(
              onPressed: onOpenSettings,
              icon: const Icon(Icons.tune, size: 18),
              label: const Text('Choose a model or add an API key'),
            ),
          ],
        ),
      ),
    );
  }
}

class _Suggestion {
  const _Suggestion({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.prompt,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final String prompt;
}
