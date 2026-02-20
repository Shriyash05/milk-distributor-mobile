import React from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { Colors } from '../theme';

/**
 * SafeContainer component that fixes white space issues across all screens
 * Uses KeyboardAvoidingView with proper Android padding like CustomerDashboard
 */
const SafeContainer = ({ children, style = {}, behavior }) => {
  return (
    <KeyboardAvoidingView 
      behavior={behavior || (Platform.OS === "ios" ? "padding" : "height")} 
      style={[styles.container, style]}
    >
      {children}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background || '#f8f9fa',
    paddingTop: Platform.OS === 'android' ? 25 : 0,
  },
});

export default SafeContainer;