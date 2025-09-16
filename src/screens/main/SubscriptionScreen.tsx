import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SubscriptionScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>👑 Premium Subscription</Text>
          <Text style={styles.subtitle}>
            Unlock unlimited access to all JAMB, WAEC, and NECO content
          </Text>
        </View>

        <View style={styles.planCard}>
          <Text style={styles.planTitle}>Premium Plan Features</Text>

          <View style={styles.featureList}>
            <Text style={styles.featureItem}>✅ Unlimited practice questions</Text>
            <Text style={styles.featureItem}>✅ Cross-exam analytics</Text>
            <Text style={styles.featureItem}>✅ Offline access</Text>
            <Text style={styles.featureItem}>✅ Progress tracking</Text>
            <Text style={styles.featureItem}>✅ Study streaks & achievements</Text>
            <Text style={styles.featureItem}>✅ Ad-free experience</Text>
            <Text style={styles.featureItem}>✅ Priority support</Text>
          </View>

          <View style={styles.pricingContainer}>
            <Text style={styles.price}>₦2,500</Text>
            <Text style={styles.period}>per month</Text>
          </View>

          <TouchableOpacity style={styles.subscribeButton}>
            <Text style={styles.subscribeButtonText}>Subscribe Now</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>📱 Coming Soon</Text>
          <Text style={styles.infoText}>
            Premium subscription features are being developed.
            Stay tuned for the full launch!
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 22,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: '#FFD700',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  planTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 20,
    textAlign: 'center',
  },
  featureList: {
    marginBottom: 24,
  },
  featureItem: {
    fontSize: 16,
    color: '#333333',
    marginBottom: 12,
    lineHeight: 22,
  },
  pricingContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  price: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  period: {
    fontSize: 16,
    color: '#666666',
  },
  subscribeButton: {
    backgroundColor: '#FFD700',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  subscribeButtonText: {
    color: '#333333',
    fontSize: 18,
    fontWeight: 'bold',
  },
  infoContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default SubscriptionScreen;