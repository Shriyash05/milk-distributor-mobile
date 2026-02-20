import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const ContactUsScreen = ({ navigation }) => {
  const openEmail = () => Linking.openURL('mailto:support@kumarmilk.com');
  const openPhone = () => Linking.openURL('tel:+919876543210');

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Contact Us</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Customer Support</Text>
          <Text style={styles.cardText}>We’re here to help you 24/7 with your orders and queries.</Text>
        </View>

        <TouchableOpacity style={styles.actionCard} onPress={openPhone}>
          <Ionicons name="call-outline" size={24} color="#54a9f7" />
          <Text style={styles.actionText}>+91 98765 43210</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionCard} onPress={openEmail}>
          <Ionicons name="mail-outline" size={24} color="#54a9f7" />
          <Text style={styles.actionText}>support@kumarmilk.com</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: { marginRight: 12 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  content: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#54a9f7', marginBottom: 6 },
  cardText: { color: '#555', lineHeight: 20 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  actionText: { marginLeft: 12, fontSize: 16, color: '#333' },
});

export default ContactUsScreen;
