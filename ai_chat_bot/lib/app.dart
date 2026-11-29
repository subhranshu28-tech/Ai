import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/theme.dart';
import 'providers/chat_controller.dart';
import 'providers/settings_controller.dart';
import 'screens/home_screen.dart';
import 'screens/settings_screen.dart';

class NovaChatApp extends StatelessWidget {
  const NovaChatApp({super.key, required this.settings, required this.chat});

  final SettingsController settings;
  final ChatController chat;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider<SettingsController>.value(value: settings),
        ChangeNotifierProvider<ChatController>.value(value: chat),
      ],
      child: Consumer<SettingsController>(
        builder: (context, controller, _) {
          return MaterialApp(
            title: 'Nova Chat',
            debugShowCheckedModeBanner: false,
            theme: AppTheme.light,
            darkTheme: AppTheme.dark,
            themeMode: controller.settings.themeMode,
            home: const HomeScreen(),
            routes: {'/settings': (_) => const SettingsScreen()},
          );
        },
      ),
    );
  }
}
