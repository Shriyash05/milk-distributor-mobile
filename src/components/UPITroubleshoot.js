import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { validateUPIAmount, analyzeUPIError, UPI_LIMITS } from '../utils/upiPaymentUtils';

const UPITroubleshoot = ({ amount, onClose }) => {
  const [diagnosticInfo, setDiagnosticInfo] = useState(null);

  const runDiagnostic = () => {
    const validation = validateUPIAmount(amount);
    const info = {
      amount: amount,
      formattedAmount: parseFloat(amount).toFixed(2),
      validation: validation,
      limits: UPI_LIMITS,
      timestamp: new Date().toISOString()
    };
    
    console.log('🔧 UPI Diagnostic Info:', info);
    setDiagnosticInfo(info);
  };

  const showLimitInfo = () => {
    Alert.alert(
      'UPI Payment Limits',
      `Standard UPI Limits:
      
• Maximum per transaction: ₹${UPI_LIMITS.MAX_AMOUNT_PER_TRANSACTION.toLocaleString('en-IN')}
• Maximum per day: ₹${UPI_LIMITS.MAX_AMOUNT_PER_DAY.toLocaleString('en-IN')}
• Minimum amount: ₹${UPI_LIMITS.MIN_AMOUNT}

Your amount: ₹${parseFloat(amount).toLocaleString('en-IN')}

Note: If you're seeing a ₹2000 limit error, this is NOT a standard UPI limit and might be a custom restriction.`,
      [{ text: 'OK' }]
    );
  };

  const testSmallAmount = () => {
    Alert.alert(
      'Test with Small Amount',
      'Try making a payment with ₹100 to test if the issue is amount-specific.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Test ₹100', onPress: () => console.log('User wants to test with ₹100') }
      ]
    );
  };

  const contactSupport = () => {
    Alert.alert(
      'Contact Support',
      `Please share this information with support:

Amount: ₹${amount}
Error: "Cannot pay more than 2000"
Device: Mobile App
Time: ${new Date().toLocaleString()}

Diagnostic: ${diagnosticInfo ? JSON.stringify(diagnosticInfo, null, 2) : 'Run diagnostic first'}`,
      [
        { text: 'Copy Info', onPress: () => console.log('Diagnostic info copied') },
        { text: 'OK' }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>UPI Payment Troubleshoot</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Ionicons name="close" size={24} color="#666" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Details</Text>
          <Text style={styles.info}>Amount: ₹{parseFloat(amount).toFixed(2)}</Text>
          <Text style={styles.info}>
            Status: {parseFloat(amount) > 2000 ? '⚠️ Above reported limit' : '✅ Below reported limit'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          
          <TouchableOpacity style={styles.actionButton} onPress={runDiagnostic}>
            <Ionicons name="search" size={20} color="#007AFF" />
            <Text style={styles.actionText}>Run Diagnostic</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={showLimitInfo}>
            <Ionicons name="information-circle" size={20} color="#007AFF" />
            <Text style={styles.actionText}>View UPI Limits</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={testSmallAmount}>
            <Ionicons name="card" size={20} color="#007AFF" />
            <Text style={styles.actionText}>Test Small Payment</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} onPress={contactSupport}>
            <Ionicons name="help-circle" size={20} color="#007AFF" />
            <Text style={styles.actionText}>Contact Support</Text>
          </TouchableOpacity>
        </View>

        {diagnosticInfo && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Diagnostic Results</Text>
            <View style={styles.diagnosticBox}>
              <Text style={styles.diagnosticText}>
                Validation: {diagnosticInfo.validation.isValid ? '✅ Valid' : '❌ Invalid'}
              </Text>
              {!diagnosticInfo.validation.isValid && (
                <Text style={styles.errorText}>
                  Error: {diagnosticInfo.validation.error}
                </Text>
              )}
              <Text style={styles.diagnosticText}>
                Formatted Amount: ₹{diagnosticInfo.formattedAmount}
              </Text>
              <Text style={styles.diagnosticText}>
                Max Allowed: ₹{UPI_LIMITS.MAX_AMOUNT_PER_TRANSACTION.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Possible Solutions</Text>
          <Text style={styles.suggestionText}>
            • Try using a different UPI app (PhonePe, Google Pay, Paytm)
            {'\n'}• Check if your bank has temporary limits
            {'\n'}• Verify your UPI app is updated
            {'\n'}• Contact your bank to check account limits
            {'\n'}• Try splitting the payment if possible
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  info: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    color: '#007AFF',
    marginLeft: 8,
    fontWeight: '500',
  },
  diagnosticBox: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  diagnosticText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 4,
  },
  errorText: {
    fontSize: 14,
    color: '#e74c3c',
    marginBottom: 4,
    fontWeight: '500',
  },
  suggestionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});

export default UPITroubleshoot;