import 'package:material_ui/material_ui.dart';

import '../data/ai_config.dart';
import '../services/ai_service.dart';

class ModelPicker extends StatefulWidget {
  const ModelPicker({
    super.key,
    required this.config,
    required this.provider,
    required this.onChanged,
  });

  final AiConfig config;
  final ProviderInfo provider;
  final ValueChanged<String> onChanged;

  @override
  State<ModelPicker> createState() => _ModelPickerState();
}

class _ModelPickerState extends State<ModelPicker> {
  final AiService _service = AiService();
  final TextEditingController _customController = TextEditingController();
  List<AiModel> _models = const [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _customController.text = widget.config.model;
    _load();
  }

  @override
  void didUpdateWidget(covariant ModelPicker oldWidget) {
    super.didUpdateWidget(oldWidget);
    final old = oldWidget.config;
    final next = widget.config;
    if (old.providerId != next.providerId ||
        old.apiKey != next.apiKey ||
        old.baseUrl != next.baseUrl ||
        old.freeModelsOnly != next.freeModelsOnly) {
      _load();
    }
    if (_customController.text != next.model &&
        !_models.any((model) => model.id == next.model)) {
      _customController.text = next.model;
    }
  }

  @override
  void dispose() {
    _customController.dispose();
    _service.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final models = await _service.fetchModels(widget.config);
      if (!mounted) return;
      setState(() {
        _models = models;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _models = const [];
        _error = error.toString();
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final current = widget.config.model.isEmpty
        ? widget.provider.defaultModel
        : widget.config.model;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'Model',
                style: theme.textTheme.titleSmall?.copyWith(
                  color: theme.colorScheme.primary,
                ),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.refresh, size: 20),
              tooltip: 'Reload models',
              onPressed: _load,
            ),
          ],
        ),
        if (_loading)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: LinearProgressIndicator(),
          )
        else if (_models.isNotEmpty)
          DropdownButtonFormField<String>(
            initialValue: current,
            isExpanded: true,
            decoration: const InputDecoration(
              labelText: 'Select a model',
              border: OutlineInputBorder(),
            ),
            items: [
              ..._models.map(
                (model) => DropdownMenuItem<String>(
                  value: model.id,
                  child: Text(
                    model.isFree ? '${model.label}  · free' : model.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
              if (!_models.any((model) => model.id == current))
                DropdownMenuItem<String>(value: current, child: Text(current)),
            ],
            onChanged: (value) {
              if (value != null) widget.onChanged(value);
            },
          )
        else
          TextField(
            controller: _customController,
            decoration: InputDecoration(
              labelText: 'Model ID',
              hintText: widget.provider.defaultModel,
              border: const OutlineInputBorder(),
              suffixIcon: const Icon(Icons.keyboard_arrow_down),
            ),
            onSubmitted: (value) => widget.onChanged(value.trim()),
            onChanged: (value) {
              if (value.trim().isNotEmpty && value != current) {
                // Keep the field responsive; commit on submit or focus loss.
              }
            },
            onTapOutside: (_) {
              final value = _customController.text.trim();
              if (value.isNotEmpty && value != current) widget.onChanged(value);
            },
          ),
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              'Could not load models: $_error',
              style: TextStyle(color: theme.colorScheme.error),
            ),
          ),
        if (!_loading && _models.isEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text(
              'Enter a model ID manually for this provider.',
              style: theme.textTheme.bodySmall?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
          ),
      ],
    );
  }
}
