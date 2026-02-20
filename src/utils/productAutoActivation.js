import simpleAuthService from '../services/simpleAuthService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Toast from 'react-native-toast-message';

/**
 * Product Auto-Activation Utility
 * 
 * This utility automatically activates products when their stock quantity > 0
 * and deactivates them when stock quantity = 0
 */
class ProductAutoActivation {
  constructor() {
    this.isProcessing = false;
    this.lastCheckTimestamp = 0;
    this.THROTTLE_INTERVAL = 5000; // 5 seconds to prevent spam
  }

  /**
   * Main function to check and auto-activate/deactivate products based on stock
   */
  async autoActivateProducts() {
    // Throttle to prevent too frequent calls
    const now = Date.now();
    if (this.isProcessing || (now - this.lastCheckTimestamp) < this.THROTTLE_INTERVAL) {
      console.log('⏳ ProductAutoActivation: Throttling activation check');
      return;
    }

    this.isProcessing = true;
    this.lastCheckTimestamp = now;

    try {
      console.log('🔄 ProductAutoActivation: Starting auto-activation check');

      // Get all products from the server
      const products = await this.fetchAllProducts();
      if (!products || products.length === 0) {
        console.log('📦 ProductAutoActivation: No products found');
        return;
      }

      console.log(`📦 ProductAutoActivation: Found ${products.length} products to check`);

      let activatedCount = 0;
      let deactivatedCount = 0;
      const updates = [];

      for (const product of products) {
        const shouldBeActive = this.shouldProductBeActive(product);
        const isCurrentlyActive = product.isActive !== false && product.available !== false;

        if (shouldBeActive && !isCurrentlyActive) {
          // Product should be active but currently isn't
          console.log(`✅ ProductAutoActivation: Activating ${product.name} (stock: ${product.stockQuantity})`);
          updates.push(this.updateProductStatus(product._id, true));
          activatedCount++;
        } else if (!shouldBeActive && isCurrentlyActive) {
          // Product should be inactive but currently is active
          console.log(`❌ ProductAutoActivation: Deactivating ${product.name} (stock: ${product.stockQuantity})`);
          updates.push(this.updateProductStatus(product._id, false));
          deactivatedCount++;
        }
      }

      // Execute all updates in parallel
      if (updates.length > 0) {
        await Promise.allSettled(updates);
        console.log(`🎉 ProductAutoActivation: Completed - ${activatedCount} activated, ${deactivatedCount} deactivated`);

        // Show success notification
        if (activatedCount > 0 || deactivatedCount > 0) {
          Toast.show({
            type: 'success',
            text1: 'Product Status Updated',
            text2: `${activatedCount} products activated, ${deactivatedCount} products deactivated`,
            position: 'top',
            visibilityTime: 3000,
          });
        }

        // Store the update timestamp for tracking
        await AsyncStorage.setItem('lastProductAutoActivationCheck', now.toString());
      } else {
        console.log('📦 ProductAutoActivation: No status changes needed');
      }

    } catch (error) {
      console.error('❌ ProductAutoActivation: Error during auto-activation:', error);
      Toast.show({
        type: 'error',
        text1: 'Product Auto-Activation Error',
        text2: 'Failed to update product status automatically',
        position: 'top',
        visibilityTime: 4000,
      });
    } finally {
      this.isProcessing = false;
    }
  }

  /**
   * Determine if a product should be active based on its stock quantity
   */
  shouldProductBeActive(product) {
    // Product should be active if:
    // 1. It has stock quantity > 0
    // 2. It's not explicitly marked as unavailable for other reasons
    const stockQuantity = Number(product.stockQuantity || product.qty || product.availableQuantity || 0);
    
    console.log(`🔍 ProductAutoActivation: Checking ${product.name}: stock=${stockQuantity}`);
    
    return stockQuantity > 0;
  }

  /**
   * Fetch all products from the server
   */
  async fetchAllProducts() {
    try {
      const response = await simpleAuthService.makeRequest('/admin/products');
      
      // Handle different response formats
      if (Array.isArray(response)) {
        return response;
      } else if (response.products && Array.isArray(response.products)) {
        return response.products;
      } else if (response.data && Array.isArray(response.data.products)) {
        return response.data.products;
      } else {
        console.warn('⚠️ ProductAutoActivation: Unexpected response format:', response);
        return [];
      }
    } catch (error) {
      console.error('❌ ProductAutoActivation: Error fetching products:', error);
      throw error;
    }
  }

  /**
   * Update a product's active status
   */
  async updateProductStatus(productId, isActive) {
    try {
      const updateData = {
        isActive: isActive,
        available: isActive,
        lastAutoActivationUpdate: new Date().toISOString(),
        autoActivationReason: isActive ? 'Stock available' : 'Out of stock'
      };

      const response = await simpleAuthService.makeRequest(`/admin/products/${productId}`, {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });

      console.log(`✅ ProductAutoActivation: Successfully updated product ${productId} to ${isActive ? 'active' : 'inactive'}`);
      return response;
    } catch (error) {
      console.error(`❌ ProductAutoActivation: Error updating product ${productId}:`, error);
      throw error;
    }
  }

  /**
   * Check if auto-activation was run recently
   */
  async getLastActivationCheck() {
    try {
      const timestamp = await AsyncStorage.getItem('lastProductAutoActivationCheck');
      return timestamp ? parseInt(timestamp, 10) : 0;
    } catch (error) {
      console.error('❌ ProductAutoActivation: Error getting last check timestamp:', error);
      return 0;
    }
  }

  /**
   * Manual trigger for immediate activation check (bypasses throttling)
   */
  async forceAutoActivation() {
    console.log('🚀 ProductAutoActivation: Force activation triggered');
    this.isProcessing = false;
    this.lastCheckTimestamp = 0;
    await this.autoActivateProducts();
  }

  /**
   * Check if a specific product should be auto-activated
   */
  async checkSingleProduct(productId) {
    try {
      console.log(`🔍 ProductAutoActivation: Checking single product ${productId}`);
      
      const response = await simpleAuthService.makeRequest(`/admin/products/${productId}`);
      const product = response.product || response;
      
      if (!product) {
        throw new Error('Product not found');
      }

      const shouldBeActive = this.shouldProductBeActive(product);
      const isCurrentlyActive = product.isActive !== false && product.available !== false;

      if (shouldBeActive && !isCurrentlyActive) {
        console.log(`✅ ProductAutoActivation: Single product activation for ${product.name}`);
        await this.updateProductStatus(productId, true);
        return { updated: true, activated: true };
      } else if (!shouldBeActive && isCurrentlyActive) {
        console.log(`❌ ProductAutoActivation: Single product deactivation for ${product.name}`);
        await this.updateProductStatus(productId, false);
        return { updated: true, activated: false };
      }

      return { updated: false, activated: isCurrentlyActive };
    } catch (error) {
      console.error(`❌ ProductAutoActivation: Error checking single product ${productId}:`, error);
      throw error;
    }
  }
}

// Export singleton instance
export default new ProductAutoActivation();

// Named exports for individual functions
export const {
  autoActivateProducts,
  shouldProductBeActive,
  checkSingleProduct,
  forceAutoActivation,
  getLastActivationCheck
} = new ProductAutoActivation();