import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../data/app_settings.dart';

class SettingsController extends ChangeNotifier {
  SettingsController(this._prefs)
      : settings = AppSettings.decode(_prefs.getString(_settingsKey));

  static const String _settingsKey = 'nova.settings.v1';

  final SharedPreferences _prefs;
  AppSettings settings;

  Future<void> update(AppSettings next) async {
    settings = next;
    await _prefs.setString(_settingsKey, AppSettings.encode(next));
    notifyListeners();
  }

  Future<void> patch({
    String? providerId,
    Map<String, String>? apiKeys,
    String? customBaseUrl,
    Map<String, String>? selectedModels,
    String? systemPrompt,
    double? temperature,
    int? maxTokens,
    bool? streaming,
    bool? freeModelsOnly,
    String? adminUrl,
    bool? adminSync,
  }) =>
      update(
        settings.copyWith(
          providerId: providerId,
          apiKeys: apiKeys,
          customBaseUrl: customBaseUrl,
          selectedModels: selectedModels,
          systemPrompt: systemPrompt,
          temperature: temperature,
          maxTokens: maxTokens,
          streaming: streaming,
          freeModelsOnly: freeModelsOnly,
          adminUrl: adminUrl,
          adminSync: adminSync,
        ),
      );

  Future<void> setThemeMode(ThemeMode mode) =>
      update(settings.copyWith(themeMode: mode));

  Future<void> setApiKey(String providerId, String key) {
    final keys = Map<String, String>.from(settings.apiKeys);
    keys[providerId] = key;
    return patch(apiKeys: keys);
  }

  Future<void> setModel(String providerId, String model) {
    final models = Map<String, String>.from(settings.selectedModels);
    models[providerId] = model;
    return patch(selectedModels: models);
  }

  Future<void> reset() => update(AppSettings());
}
