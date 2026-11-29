import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'providers/chat_controller.dart';
import 'providers/settings_controller.dart';
import 'services/admin_service.dart';
import 'services/ai_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final prefs = await SharedPreferences.getInstance();
  final settings = SettingsController(prefs);
  final adminService = AdminService();
  final chat = ChatController(
    prefs: prefs,
    settings: settings,
    aiService: AiService(),
    adminService: adminService,
  );

  runApp(NovaChatApp(settings: settings, chat: chat));
}
