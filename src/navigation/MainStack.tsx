import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { MainStackParamList } from './types';

// Main Screens
import DashboardScreen from '../screens/main/DashboardScreen';
import ExamHomeScreen from '../screens/main/ExamHomeScreen';
import SubjectListScreen from '../screens/main/SubjectListScreen';
import TopicSelectionScreen from '../screens/main/TopicSelectionScreen';
import QuizScreen from '../screens/main/QuizScreen';
import ResultScreen from '../screens/main/ResultScreen';
import ProgressScreen from '../screens/main/ProgressScreen';
import SubscriptionScreen from '../screens/main/SubscriptionScreen';
import ProfileScreen from '../screens/main/ProfileScreen';

const Stack = createStackNavigator<MainStackParamList>();

const MainStack: React.FC = () => {
  return (
    <Stack.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerStyle: {
          backgroundColor: '#FFFFFF',
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: '#E0E0E0',
        },
        headerTitleStyle: {
          fontSize: 18,
          fontWeight: '600',
          color: '#333333',
        },
        headerTintColor: '#333333',
        headerBackTitleVisible: false,
        gestureEnabled: true,
      }}
    >
      <Stack.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={({ navigation }) => ({
          title: 'TunedU',
          headerRight: () => (
            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => navigation.navigate('Profile')}
            >
              <Text style={styles.profileButtonText}>👤</Text>
            </TouchableOpacity>
          ),
        })}
      />

      <Stack.Screen
        name="ExamHome"
        component={ExamHomeScreen}
        options={({ route }) => ({
          title: `${route.params.examType} Preparation`,
          headerStyle: {
            backgroundColor: '#FFFFFF',
            elevation: 0,
            shadowOpacity: 0,
          },
        })}
      />

      <Stack.Screen
        name="SubjectList"
        component={SubjectListScreen}
        options={({ route }) => ({
          title: `${route.params.examType} Subjects`,
        })}
      />

      <Stack.Screen
        name="TopicSelection"
        component={TopicSelectionScreen}
        options={({ route }) => ({
          title: route.params.subjectName,
        })}
      />

      <Stack.Screen
        name="Quiz"
        component={QuizScreen}
        options={{
          headerShown: false, // Custom header in QuizScreen
          gestureEnabled: false,
        }}
      />

      <Stack.Screen
        name="Result"
        component={ResultScreen}
        options={{
          title: 'Quiz Results',
          headerLeft: () => null, // Disable back button on results
          gestureEnabled: false,
        }}
      />

      <Stack.Screen
        name="Progress"
        component={ProgressScreen}
        options={{
          title: 'My Progress',
        }}
      />

      <Stack.Screen
        name="Subscription"
        component={SubscriptionScreen}
        options={{
          title: 'Premium Subscription',
        }}
      />

      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: 'Profile',
        }}
      />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  profileButton: {
    marginRight: 16,
    padding: 8,
  },
  profileButtonText: {
    fontSize: 20,
  },
});

export default MainStack;