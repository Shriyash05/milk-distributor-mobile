/**
 * UPI Payment Utilities
 * Handles UPI payment validation, limits, and error messages
 */

export const UPI_LIMITS = {
  // Standard UPI limits (per transaction)
  MIN_AMOUNT: 1,
  MAX_AMOUNT_PER_TRANSACTION: 100000, // ₹1,00,000
  MAX_AMOUNT_PER_DAY: 100000, // ₹1,00,000 per day
  
  // Common bank-specific limits (these can vary)
  BANK_LIMITS: {
    SBI: { perTransaction: 100000, perDay: 100000 },
    HDFC: { perTransaction: 100000, perDay: 100000 },
    ICICI: { perTransaction: 100000, perDay: 100000 },
    AXIS: { perTransaction: 100000, perDay: 100000 },
    KOTAK: { perTransaction: 100000, perDay: 100000 },
    DEFAULT: { perTransaction: 100000, perDay: 100000 }
  }
};

/**
 * Validate UPI payment amount
 * @param {number} amount - Amount to validate
 * @param {string} bankType - Bank type (optional)
 * @returns {object} Validation result
 */
export const validateUPIAmount = (amount, bankType = 'DEFAULT') => {
  console.log('🔍 Validating UPI amount:', { amount, bankType });
  
  const numAmount = parseFloat(amount);
  
  if (isNaN(numAmount) || numAmount <= 0) {
    return {
      isValid: false,
      error: 'Invalid amount. Please enter a valid number.',
      errorCode: 'INVALID_AMOUNT'
    };
  }
  
  if (numAmount < UPI_LIMITS.MIN_AMOUNT) {
    return {
      isValid: false,
      error: `Minimum UPI transaction amount is ₹${UPI_LIMITS.MIN_AMOUNT}.`,
      errorCode: 'AMOUNT_TOO_LOW'
    };
  }
  
  const bankLimit = UPI_LIMITS.BANK_LIMITS[bankType] || UPI_LIMITS.BANK_LIMITS.DEFAULT;
  
  if (numAmount > bankLimit.perTransaction) {
    return {
      isValid: false,
      error: `Amount exceeds maximum UPI transaction limit of ₹${bankLimit.perTransaction.toLocaleString('en-IN')}. Please use a different payment method or split the payment.`,
      errorCode: 'AMOUNT_TOO_HIGH',
      suggestedLimit: bankLimit.perTransaction
    };
  }
  
  return {
    isValid: true,
    amount: numAmount,
    formattedAmount: numAmount.toFixed(2)
  };
};

/**
 * Get UPI app specific limits (these are approximations and may vary)
 */
export const UPI_APP_LIMITS = {
  'Google Pay': { maxPerTransaction: 100000, maxPerDay: 100000 },
  'PhonePe': { maxPerTransaction: 100000, maxPerDay: 100000 },
  'Paytm': { maxPerTransaction: 100000, maxPerDay: 100000 },
  'BHIM': { maxPerTransaction: 100000, maxPerDay: 100000 },
  'Amazon Pay': { maxPerTransaction: 100000, maxPerDay: 100000 }
};

/**
 * Check if the "2000 limit" error might be coming from a specific source
 * @param {string} errorMessage - Error message to analyze
 * @returns {object} Analysis result
 */
export const analyzeUPIError = (errorMessage) => {
  console.log('🔍 Analyzing UPI error:', errorMessage);
  
  const message = errorMessage.toLowerCase();
  
  if (message.includes('2000')) {
    return {
      isLimitError: true,
      possibleCause: '2000_LIMIT_DETECTED',
      suggestions: [
        'This might be a custom validation in your app',
        'Check if there\'s a hardcoded limit somewhere',
        'Verify bank account monthly/daily limits',
        'Contact your bank to check account limits'
      ]
    };
  }
  
  if (message.includes('limit') || message.includes('exceed')) {
    return {
      isLimitError: true,
      possibleCause: 'GENERAL_LIMIT_ERROR',
      suggestions: [
        'Check your bank account limits',
        'Verify UPI app limits',
        'Try a smaller amount first'
      ]
    };
  }
  
  return {
    isLimitError: false,
    possibleCause: 'OTHER_ERROR',
    suggestions: ['Check internet connection', 'Try again after some time']
  };
};

/**
 * Format UPI amount for display
 * @param {number} amount - Amount to format
 * @returns {string} Formatted amount
 */
export const formatUPIAmount = (amount) => {
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount)) return '0.00';
  return numAmount.toFixed(2);
};

/**
 * Generate safe UPI payment URL
 * @param {object} params - Payment parameters
 * @returns {object} URL generation result
 */
export const generateSafeUPIUrl = ({ upiId, merchantName, amount, orderId, currency = 'INR' }) => {
  try {
    console.log('🔗 Generating safe UPI URL:', { upiId, merchantName, amount, orderId });
    
    const validation = validateUPIAmount(amount);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
        errorCode: validation.errorCode
      };
    }
    
    const params = new URLSearchParams({
      pa: upiId,
      pn: merchantName,
      am: validation.formattedAmount,
      cu: currency,
      tn: `Order #${orderId} - ${merchantName}`
    });
    
    const upiUrl = `upi://pay?${params.toString()}`;
    
    console.log('✅ Safe UPI URL generated:', {
      url: upiUrl,
      length: upiUrl.length,
      validatedAmount: validation.formattedAmount
    });
    
    return {
      success: true,
      url: upiUrl,
      validatedAmount: validation.formattedAmount,
      originalAmount: amount
    };
    
  } catch (error) {
    console.error('❌ Error generating UPI URL:', error);
    return {
      success: false,
      error: 'Failed to generate payment URL',
      errorCode: 'URL_GENERATION_FAILED'
    };
  }
};

/**
 * Check if error message indicates the mysterious 2000 limit
 */
export const is2000LimitError = (errorMessage) => {
  if (!errorMessage) return false;
  const message = errorMessage.toLowerCase();
  return message.includes('2000') && 
         (message.includes('limit') || message.includes('exceed') || message.includes('cannot') || message.includes('max'));
};

/**
 * Get user-friendly error message for UPI payment issues
 */
export const getUPIErrorMessage = (error, amount) => {
  if (is2000LimitError(error.message || error)) {
    return {
      title: 'Payment Limit Issue',
      message: `The system is showing a ₹2000 limit error for amount ₹${amount}. This might be a temporary issue. Please try:\n\n1. Use a different UPI app\n2. Check with your bank\n3. Contact support if this persists\n\nNote: Standard UPI limits are much higher (₹1,00,000 per transaction).`,
      actions: ['Try Different App', 'Contact Support', 'OK']
    };
  }
  
  const analysis = analyzeUPIError(error.message || error);
  
  if (analysis.isLimitError) {
    return {
      title: 'Payment Limit Exceeded',
      message: `Your payment amount exceeds the allowed limit. ${analysis.suggestions.join(' ')}`,
      actions: ['Try Lower Amount', 'Check Bank Limits', 'OK']
    };
  }
  
  return {
    title: 'Payment Error',
    message: 'Unable to process UPI payment. Please try again or use a different payment method.',
    actions: ['Retry', 'Use Different Method', 'OK']
  };
};