/**
 * TunedU - Nigerian Exam Preparation App
 * Supporting JAMB, WAEC, and NECO examinations
 *
 * @format
 */

import React, { useEffect } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './src/store';
import AppNavigator from './src/navigation/AppNavigator';
// Temporarily disable Firebase import
// import { initializeFirebase } from './src/services/firebase';

function App() {
  // Temporarily disable Firebase initialization
  // useEffect(() => {
  //   // Initialize Firebase services
  //   initializeFirebase()
  //     .then(() => {
  //       console.log('Firebase services initialized successfully in App');
  //     })
  //     .catch((error) => {
  //       console.error('Firebase initialization failed in App:', error);
  //     });
  // }, []);

  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <SafeAreaProvider>
          <StatusBar
            barStyle="dark-content"
            backgroundColor="#FFFFFF"
            translucent={false}
          />
          <AppNavigator />
        </SafeAreaProvider>
      </PersistGate>
    </Provider>
  );
}

export default App;
