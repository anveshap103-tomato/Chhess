import { createNativeStackNavigator } from '@react-navigation/native-stack';
import GameScreen from '../screens/GameScreen';
import GameSetupScreen from '../screens/GameSetupScreen';
import GameHistoryScreen from '../screens/GameHistoryScreen';
import HomeScreen from '../screens/HomeScreen';
import SettingsScreen from '../screens/SettingsScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerStyle: { backgroundColor: '#f5f4ef' },
        headerTintColor: '#245a43',
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: '#f5f4ef' },
      }}
    >
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="GameSetup" component={GameSetupScreen} options={{ title: 'Game Setup' }} />
      <Stack.Screen name="GameHistory" component={GameHistoryScreen} options={{ title: 'Game History' }} />
      <Stack.Screen name="Game" component={GameScreen} options={{ title: 'Chess Game' }} />
    </Stack.Navigator>
  );
}
