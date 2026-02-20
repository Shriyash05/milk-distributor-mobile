// GooglePayQR.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
  Clipboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import * as LinkingExpo from 'expo-linking';
import * as ClipboardExpo from 'expo-clipboard';

const GooglePayQR = ({ amount, orderId, onPaymentComplete, onBack }) => {
  const upiId = 'shreyy954@okaxis'; // merchant UPI
  const merchantName = 'Kumar Milk Distributors';
  const safeAmount = amount && !isNaN(amount) ? parseFloat(amount) : 0;
  const formattedAmount = safeAmount.toFixed(2);

  const [paymentStatus, setPaymentStatus] = useState(null);

  const generateUpiUrl = () => {
    const callbackUrl = LinkingExpo.createURL('upi-response'); // expo deep link
    const params = new URLSearchParams({
      pa: upiId,
      pn: merchantName,
      am: formattedAmount,
      cu: 'INR',
      tn: `Order #${orderId || Date.now()} - ${merchantName}`,
      tr: `${orderId || Date.now()}_${Date.now()}`, // unique transaction ID
      url: callbackUrl,
    });
    return `upi://pay?${params.toString()}`;
  };

  const handleUpiResponse = (url) => {
    if (!url) return;
    const queryString = url.split('?')[1];
    if (!queryString) return;

    const params = new URLSearchParams(queryString);
    const status = params.get('Status') || params.get('status');

    if (status && status.toLowerCase() === 'success') {
      setPaymentStatus('SUCCESS');
      Alert.alert(
        'Payment Successful ✅',
        `Transaction completed.`,
        [{ text: 'OK', onPress: onPaymentComplete }]
      );
    } else if (status && status.toLowerCase() === 'failure') {
      setPaymentStatus('FAILED');
      Alert.alert(
        'Payment Failed ❌',
        'The transaction was not completed. Please try again.',
        [{ text: 'OK' }]
      );
    } else if (status && status.toLowerCase() === 'submitted') {
      setPaymentStatus('PENDING');
      Alert.alert(
        'Payment Pending ⏳',
        'Payment is being processed. Please check your UPI app for confirmation.',
        [{ text: 'OK' }]
      );
    } else {
      setPaymentStatus('CANCELLED');
      Alert.alert('Payment Cancelled ⚠️', 'You cancelled the payment.', [{ text: 'OK' }]);
    }
  };

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleUpiResponse(url);
    });
    return () => subscription.remove();
  }, []);

  const handlePayNowPress = async () => {
    try {
      const upiUrl = generateUpiUrl();
      const supported = await Linking.canOpenURL(upiUrl);

      if (supported) {
        await Linking.openURL(upiUrl);
      } else {
        const gpayUrl = `tez://upi/pay?${upiUrl.split('?')[1]}`;
        const gpaySupported = await Linking.canOpenURL(gpayUrl);

        if (gpaySupported) {
          await Linking.openURL(gpayUrl);
        } else {
          Alert.alert(
            'No UPI App Found',
            'Install Google Pay, PhonePe, Paytm, or BHIM to complete payment.',
            [{ text: 'OK' }]
          );
        }
      }
    } catch (error) {
      console.error('Error opening UPI:', error);
      Alert.alert('Error', 'Unable to initiate payment. Try again.');
    }
  };

  const copyUpiIdToClipboard = async () => {
    await ClipboardExpo.setStringAsync(upiId);
    Alert.alert('Copied ✅', `UPI ID ${upiId} copied to clipboard`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
          <Text style={styles.backText}>Back to Cart</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Scan QR Code to Pay</Text>

      <View style={styles.qrCodeWrapper}>
        <QRCode
          value={generateUpiUrl()}
          size={180}
          color="#000"
          backgroundColor="#fff"
        />
        <Text style={styles.qrLabel}>Scan to Pay ₹{formattedAmount}</Text>
      </View>

      <View style={styles.paymentDetails}>
        <Text style={styles.merchantName}>{merchantName}</Text>
        <View style={styles.upiRow}>
          <Text style={styles.upiId}>{upiId}</Text>
          <TouchableOpacity onPress={copyUpiIdToClipboard} style={styles.copyButton}>
            <Ionicons name="copy" size={18} color="#1a73e8" />
          </TouchableOpacity>
        </View>
        <Text style={styles.amount}>₹{formattedAmount}</Text>
      </View>

      <TouchableOpacity style={styles.payButton} onPress={handlePayNowPress}>
        <Ionicons name="card" size={24} color="#fff" />
        <Text style={styles.payButtonText}>Pay with UPI Apps</Text>
      </TouchableOpacity>

      <View style={styles.instructions}>
        <Text style={styles.instructionTitle}>Steps:</Text>
        <Text style={styles.instructionText}>
          1. Tap “Pay with UPI Apps” or scan QR code{'\n'}
          2. Complete payment in your UPI app{'\n'}
          3. Wait for automatic success validation{'\n'}
          4. Upload payment proof from gallery if asked
        </Text>
      </View>

      {paymentStatus && (
        <Text
          style={[
            styles.statusText,
            paymentStatus === 'SUCCESS' ? styles.success :
            paymentStatus === 'FAILED' ? styles.failed :
            styles.pending
          ]}
        >
          Payment Status: {paymentStatus}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { alignItems: 'center', padding: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  backButton: { flexDirection: 'row', alignItems: 'center' },
  backText: { marginLeft: 6, color: '#333', fontWeight: '600' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 20 },
  qrCodeWrapper: { marginBottom: 20, alignItems: 'center' },
  qrLabel: { fontSize: 16, color: '#2e7d32', fontWeight: 'bold', marginTop: 8 },
  paymentDetails: { alignItems: 'center', marginBottom: 16, width: '100%' },
  merchantName: { fontSize: 18, fontWeight: 'bold' },
  upiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  upiId: { color: '#1a73e8', fontWeight: '600', fontSize: 16 },
  copyButton: { padding: 4 },
  amount: { fontSize: 24, fontWeight: 'bold', color: '#2e7d32', marginTop: 4 },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a73e8',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 25,
    marginBottom: 12,
    gap: 8,
  },
  payButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  instructions: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    width: '100%',
    marginBottom: 12,
  },
  instructionTitle: { fontWeight: 'bold', marginBottom: 4 },
  instructionText: { color: '#555', fontSize: 13, lineHeight: 18 },
  statusText: { fontWeight: 'bold', marginTop: 10, fontSize: 15 },
  success: { color: 'green' },
  failed: { color: 'red' },
  pending: { color: '#ff9800' },
});

export default GooglePayQR;
