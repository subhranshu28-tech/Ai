import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../data/ai_config.dart';
import '../providers/chat_controller.dart';
import '../providers/settings_controller.dart';
import '../widgets/model_picker.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  bool _obscureKey = true;
  late final TextEditingController _adminUrlController;

  @override
  void initState() {
    super.initState();
    _adminUrlController = TextEditingController(
      text: context.read<SettingsController>().settings.adminUrl,
    );
  }

  @override
  void dispose() {
    _adminUrlController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<SettingsController>(
      builder: (context, controller, _) {
        final settings = controller.settings;
        final provider = providerById(settings.providerId);
        final model = settings.modelFor(
          provider.id,
          fallback: provider.defaultModel,
        );
        final config = settings.toAiConfig(provider.id, model);
        final theme = Theme.of(context);

        return Scaffold(
          appBar: AppBar(
            title: const Text('Settings'),
            actions: [
              IconButton(
                icon: const Icon(Icons.restart_alt),
                tooltip: 'Reset settings',
                onPressed: () async {
                  final confirmed = await showDialog<bool>(
                    context: context,
                    builder: (context) => AlertDialog(
                      title: const Text('Reset settings?'),
                      content: const Text(
                        'Provider, model and conversation settings return '
                        'to their defaults.',
                      ),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.pop(context, false),
                          child: const Text('Cancel'),
                        ),
                        FilledButton(
                          onPressed: () => Navigator.pop(context, true),
                          child: const Text('Reset'),
                        ),
                      ],
                    ),
                  );
                  if (confirmed ?? false) {
                    await controller.reset();
                    _adminUrlController.text = controller.settings.adminUrl;
                  }
                },
              ),
            ],
          ),
          body: ListView(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 32),
            children: [
              _Section(
                title: 'AI provider',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    DropdownButtonFormField<String>(
                      initialValue: settings.providerId,
                      isExpanded: true,
                      decoration: const InputDecoration(
                        labelText: 'Provider',
                        border: OutlineInputBorder(),
                      ),
                      items: kProviders
                          .map(
                            (item) => DropdownMenuItem<String>(
                              value: item.id,
                              child: Text(item.label),
                            ),
                          )
                          .toList(),
                      onChanged: (value) {
                        if (value != null) {
                          controller.patch(providerId: value);
                        }
                      },
                    ),
                    const SizedBox(height: 10),
                    Text(
                      provider.description,
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 16),
                    TextField(
                      obscureText: _obscureKey,
                      enableSuggestions: false,
                      autocorrect: false,
                      decoration: InputDecoration(
                        labelText: provider.requiresKey
                            ? '${provider.label} API key'
                            : 'API key (optional)',
                        hintText: provider.keyHint,
                        border: const OutlineInputBorder(),
                        suffixIcon: IconButton(
                          icon: Icon(
                            _obscureKey
                                ? Icons.visibility_outlined
                                : Icons.visibility_off_outlined,
                          ),
                          tooltip: _obscureKey ? 'Show key' : 'Hide key',
                          onPressed: () =>
                              setState(() => _obscureKey = !_obscureKey),
                        ),
                      ),
                      onChanged: (value) =>
                          controller.setApiKey(provider.id, value.trim()),
                    ),
                    if (provider.docsUrl.isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: SelectableText(
                          'Get a key: ${provider.docsUrl}',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.primary,
                          ),
                        ),
                      ),
                    if (provider.id == 'custom') ...[
                      const SizedBox(height: 16),
                      TextField(
                        decoration: const InputDecoration(
                          labelText: 'Base URL',
                          hintText: 'https://api.example.com/v1',
                          border: OutlineInputBorder(),
                        ),
                        onChanged: (value) =>
                            controller.patch(customBaseUrl: value.trim()),
                      ),
                    ],
                    if (provider.id == 'openrouter') ...[
                      const SizedBox(height: 12),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Free models only'),
                        subtitle: const Text(
                          'Show only models ending in :free',
                        ),
                        value: settings.freeModelsOnly,
                        onChanged: (value) =>
                            controller.patch(freeModelsOnly: value),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _Section(
                title: 'Model',
                child: ModelPicker(
                  config: config,
                  provider: provider,
                  onChanged: (value) => controller.setModel(provider.id, value),
                ),
              ),
              const SizedBox(height: 12),
              _Section(
                title: 'Conversation',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TextField(
                      maxLines: 4,
                      decoration: const InputDecoration(
                        labelText: 'System prompt',
                        alignLabelWithHint: true,
                        border: OutlineInputBorder(),
                      ),
                      onChanged: (value) =>
                          controller.patch(systemPrompt: value),
                    ),
                    const SizedBox(height: 12),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Stream responses'),
                      subtitle: const Text(
                        'Show the answer as it is generated',
                      ),
                      value: settings.streaming,
                      onChanged: (value) => controller.patch(streaming: value),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Temperature: ${settings.temperature.toStringAsFixed(1)}',
                      style: theme.textTheme.bodyMedium,
                    ),
                    Slider(
                      value: settings.temperature.clamp(0.0, 2.0).toDouble(),
                      min: 0,
                      max: 2,
                      divisions: 20,
                      label: settings.temperature.toStringAsFixed(1),
                      onChanged: (value) =>
                          controller.patch(temperature: value),
                    ),
                    Text(
                      'Max tokens: ${settings.maxTokens}',
                      style: theme.textTheme.bodyMedium,
                    ),
                    Slider(
                      value: settings.maxTokens.clamp(256, 8192).toDouble(),
                      min: 256,
                      max: 8192,
                      divisions: 31,
                      label: '${settings.maxTokens}',
                      onChanged: (value) =>
                          controller.patch(maxTokens: value.round()),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _Section(
                title: 'Appearance',
                child: SegmentedButton<ThemeMode>(
                  segments: const [
                    ButtonSegment(
                      value: ThemeMode.system,
                      icon: Icon(Icons.brightness_auto),
                      label: Text('System'),
                    ),
                    ButtonSegment(
                      value: ThemeMode.light,
                      icon: Icon(Icons.light_mode),
                      label: Text('Light'),
                    ),
                    ButtonSegment(
                      value: ThemeMode.dark,
                      icon: Icon(Icons.dark_mode),
                      label: Text('Dark'),
                    ),
                  ],
                  selected: {settings.themeMode},
                  onSelectionChanged: (values) =>
                      controller.setThemeMode(values.first),
                ),
              ),
              const SizedBox(height: 12),
              _Section(
                title: 'Admin sync',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    TextField(
                      controller: _adminUrlController,
                      decoration: const InputDecoration(
                        labelText: 'Admin server URL',
                        hintText: 'https://nova-server-fnzu.onrender.com',
                        border: OutlineInputBorder(),
                      ),
                      onChanged: (value) =>
                          controller.patch(adminUrl: value.trim()),
                    ),
                    const SizedBox(height: 8),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Report to Nova Admin'),
                      subtitle: const Text(
                        'Send chat metadata and usage to the admin console',
                      ),
                      value: settings.adminSync,
                      onChanged: (value) => controller.patch(adminSync: value),
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      onPressed: () async {
                        final sent =
                            await context.read<ChatController>().syncNow();
                        if (!context.mounted) return;
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text(
                              sent
                                  ? 'Synced with Nova Admin'
                                  : 'Admin server unavailable — sync skipped',
                            ),
                          ),
                        );
                      },
                      icon: const Icon(Icons.cloud_upload_outlined),
                      label: const Text('Sync now'),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'The hosted server URL works on devices and emulators. '
                      'Use 10.0.2.2:3001 only for a local bridge in the emulator.',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              _Section(
                title: 'Data',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    OutlinedButton.icon(
                      onPressed: () async {
                        final confirmed = await showDialog<bool>(
                          context: context,
                          builder: (context) => AlertDialog(
                            title: const Text('Delete all chats?'),
                            content: const Text(
                              'Every conversation on this device will be '
                              'removed. This cannot be undone.',
                            ),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.pop(context, false),
                                child: const Text('Cancel'),
                              ),
                              FilledButton(
                                onPressed: () => Navigator.pop(context, true),
                                child: const Text('Delete all'),
                              ),
                            ],
                          ),
                        );
                        if (confirmed ?? false) {
                          // ignore: use_build_context_synchronously
                          context.read<ChatController>().clearAllThreads();
                        }
                      },
                      icon: const Icon(Icons.delete_forever_outlined),
                      label: const Text('Delete all chats'),
                    ),
                    const SizedBox(height: 10),
                    Text(
                      'Chats and settings are stored locally on your device. '
                      'API keys are only sent to the provider you select.',
                      style: theme.textTheme.bodySmall?.copyWith(
                        color: theme.colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title.toUpperCase(),
              style: theme.textTheme.labelLarge?.copyWith(
                color: theme.colorScheme.primary,
                letterSpacing: 0.6,
              ),
            ),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}
