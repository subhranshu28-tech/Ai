import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'providers/chat_controller.dart';
import 'providers/settings_controller.dart';
import 'services/ai_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final prefs = await SharedPreferences.getInstance();
  final settings = SettingsController(prefs);
  final chat = ChatController(
    prefs: prefs,
    settings: settings,
    aiService: AiService(),
  );

  runApp(NovaChatApp(settings: settings, chat: chat));
}
