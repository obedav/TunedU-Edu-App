import { AppRegistry } from 'react-native';
import App from './App';

// Register the main component
AppRegistry.registerComponent('TunedU', () => App);

// Run the app
AppRegistry.runApplication('TunedU', {
  rootTag: document.getElementById('app-root')
});