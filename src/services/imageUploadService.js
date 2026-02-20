import * as FileSystem from 'expo-file-system';
import simpleAuthService from './simpleAuthService';
import Toast from 'react-native-toast-message';

/**
 * Image Upload Service for Payment Proof Images
 * 
 * Handles uploading local payment proof images to the server
 * to prevent expiration of local URIs
 */
class ImageUploadService {
  constructor() {
    this.uploadInProgress = new Set(); // Track ongoing uploads to prevent duplicates
  }

  /**
   * Upload a payment proof image from local URI to server
   * @param {string} localUri - Local device URI from ImagePicker
   * @param {Object} options - Upload options
   * @returns {Promise<string>} Server URL of uploaded image
   */
  async uploadPaymentProof(localUri, options = {}) {
    if (!localUri) {
      throw new Error('No image URI provided');
    }

    // Check if upload is already in progress for this URI
    if (this.uploadInProgress.has(localUri)) {
      console.log('🔄 Upload already in progress for URI:', localUri.substring(0, 50) + '...');
      throw new Error('Upload already in progress for this image');
    }

    this.uploadInProgress.add(localUri);

    try {
      console.log('📤 Starting payment proof upload:', localUri.substring(0, 50) + '...');

      // Get file info
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      if (!fileInfo.exists) {
        throw new Error('Selected image file no longer exists');
      }

      console.log('📄 File info:', {
        exists: fileInfo.exists,
        size: fileInfo.size,
        uri: localUri.substring(0, 50) + '...'
      });

      // Generate unique filename
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const extension = this.getFileExtension(localUri) || 'jpg';
      const filename = `payment_proof_${timestamp}_${randomSuffix}.${extension}`;

      // Create FormData for upload
      const formData = new FormData();
      formData.append('paymentScreenshot', {
        uri: localUri,
        type: this.getMimeType(extension),
        name: filename
      } as any);

      // Add optional metadata
      if (options.orderGroupId) {
        formData.append('orderGroupId', options.orderGroupId);
      }
      if (options.customerId) {
        formData.append('customerId', options.customerId);
      }

      console.log('🚀 Uploading payment proof with filename:', filename);

      // Upload to server
      const response = await this.uploadFormData('/api/upload/payment-proof', formData);
      
      if (response.success && response.filename) {
        const serverUrl = this.getServerImageUrl(response.filename);
        console.log('✅ Payment proof uploaded successfully:', serverUrl);
        
        // Show success notification
        Toast.show({
          type: 'success',
          text1: 'Payment Proof Uploaded',
          text2: 'Image saved successfully',
          position: 'top',
          visibilityTime: 2000,
        });

        return serverUrl;
      } else {
        throw new Error(response.message || 'Upload failed');
      }

    } catch (error) {
      console.error('❌ Payment proof upload failed:', error);
      
      Toast.show({
        type: 'error',
        text1: 'Upload Failed',
        text2: error.message || 'Could not upload payment proof',
        position: 'top',
        visibilityTime: 3000,
      });

      throw error;
    } finally {
      this.uploadInProgress.delete(localUri);
    }
  }

  /**
   * Upload FormData using fetch (since simpleAuthService doesn't handle FormData)
   */
  async uploadFormData(endpoint, formData) {
    const apiBaseUrl = await simpleAuthService.ensureInitialized();
    const url = `${apiBaseUrl}${endpoint}`;
    const token = await simpleAuthService.getStoredToken();

    const headers = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    console.log('📡 Uploading to:', url);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: formData,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Upload timeout. Please check your connection.');
      }
      throw error;
    }
  }

  /**
   * Get file extension from URI
   */
  getFileExtension(uri) {
    const match = uri.match(/\.([a-zA-Z0-9]+)(\?|$)/);
    return match ? match[1].toLowerCase() : null;
  }

  /**
   * Get MIME type from extension
   */
  getMimeType(extension) {
    const mimeTypes = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      webp: 'image/webp'
    };
    return mimeTypes[extension.toLowerCase()] || 'image/jpeg';
  }

  /**
   * Convert server filename to full URL
   */
  getServerImageUrl(filename) {
    // The server serves uploaded files from /uploads/ endpoint
    return `${simpleAuthService.apiBaseUrl}/uploads/${filename}`;
  }

  /**
   * Check if a URI is a local device URI that needs uploading
   */
  isLocalUri(uri) {
    if (!uri || typeof uri !== 'string') return false;
    
    // Check for local URI patterns
    return uri.startsWith('file://') || 
           uri.startsWith('content://') || 
           uri.startsWith('ph://') || // iOS Photos
           uri.startsWith('assets-library://'); // iOS Assets Library
  }

  /**
   * Check if a URI is already a server URL
   */
  isServerUrl(uri) {
    if (!uri || typeof uri !== 'string') return false;
    
    return uri.startsWith('http://') || uri.startsWith('https://');
  }

  /**
   * Validate image before upload
   */
  async validateImage(localUri) {
    try {
      const fileInfo = await FileSystem.getInfoAsync(localUri);
      
      if (!fileInfo.exists) {
        throw new Error('Image file does not exist');
      }

      // Check file size (limit to 10MB)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (fileInfo.size > maxSize) {
        throw new Error('Image file is too large (max 10MB)');
      }

      // Check if it's likely an image based on extension
      const extension = this.getFileExtension(localUri);
      const validExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
      if (extension && !validExtensions.includes(extension)) {
        throw new Error('Invalid image format. Please use JPG, PNG, GIF, or WebP');
      }

      return true;
    } catch (error) {
      console.error('❌ Image validation failed:', error);
      throw error;
    }
  }

  /**
   * Process payment proof: validate, upload if needed, return server URL
   */
  async processPaymentProof(paymentProofUri, options = {}) {
    if (!paymentProofUri) {
      return null;
    }

    // If it's already a server URL, return as-is
    if (this.isServerUrl(paymentProofUri)) {
      console.log('✅ Payment proof is already a server URL:', paymentProofUri);
      return paymentProofUri;
    }

    // If it's a local URI, validate and upload
    if (this.isLocalUri(paymentProofUri)) {
      console.log('📱 Payment proof is a local URI, uploading...');
      await this.validateImage(paymentProofUri);
      return await this.uploadPaymentProof(paymentProofUri, options);
    }

    // If it's neither, it might be an invalid URI
    console.warn('⚠️ Unknown payment proof URI format:', paymentProofUri);
    throw new Error('Invalid payment proof format');
  }

  /**
   * Clean up old local URIs (for maintenance)
   */
  async cleanupLocalCache() {
    // This could be implemented to clean up old cached images
    // For now, just log that cleanup would happen here
    console.log('🧹 Image cache cleanup (not implemented)');
  }
}

// Export singleton instance
export default new ImageUploadService();

// Named exports for specific functions
export const {
  uploadPaymentProof,
  processPaymentProof,
  isLocalUri,
  isServerUrl,
  validateImage
} = new ImageUploadService();