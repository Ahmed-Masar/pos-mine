/**
 * Utility functions for converting between English (backend) and Arabic (frontend) subscription types
 */

// Mapping from English (backend) to Arabic (frontend)
const ENGLISH_TO_ARABIC: Record<string, string> = {
  'daily': 'يومي',
  'monthly': 'شهري',
  'three_months': '3 أشهر',
  'six_months': '6 أشهر',
  'yearly': 'سنة',
};

// Mapping from Arabic (frontend) to English (backend)
const ARABIC_TO_ENGLISH: Record<string, string> = {
  'يومي': 'daily',
  'شهري': 'monthly',
  '3 أشهر': 'three_months',
  '6 أشهر': 'six_months',
  'سنة': 'yearly',
};

/**
 * Convert English subscription type to Arabic
 * @param englishType - English subscription type (e.g., "daily", "monthly")
 * @returns Arabic subscription type (e.g., "يومي", "شهري")
 */
export function englishToArabic(englishType: string): string {
  // Handle VIP suffix
  if (englishType.endsWith('_VIP') || englishType.endsWith('Vip')) {
    const baseType = englishType.replace(/_VIP$/, '').replace(/Vip$/, '');
    const arabicBase = ENGLISH_TO_ARABIC[baseType] || baseType;
    return `${arabicBase}_VIP`;
  }
  
  return ENGLISH_TO_ARABIC[englishType] || englishType;
}

/**
 * Convert Arabic subscription type to English
 * @param arabicType - Arabic subscription type (e.g., "يومي", "شهري")
 * @returns English subscription type (e.g., "daily", "monthly")
 */
export function arabicToEnglish(arabicType: string): string {
  if (arabicType.endsWith('_VIP')) {
    const baseType = arabicType.replace(/_VIP$/, '');
    const englishBase = ARABIC_TO_ENGLISH[baseType] || baseType;
    return `${englishBase}_VIP`;
  }
  
  return ARABIC_TO_ENGLISH[arabicType] || arabicType;
}

/**
 * Subscription Price Structure
 */
export interface SubscriptionPrice {
  normal: number;
  vip: number;
  isActive: boolean;
}

/**
 * Convert prices object from English keys to Arabic keys
 * @param prices - Prices object with English keys and new structure { normal, vip, isActive }
 * @returns Prices object with Arabic keys and new structure
 */
export function convertPricesToArabic(
  prices: Record<string, { normal: number; vip: number; isActive: boolean }>
): Record<string, { normal: number; vip: number; isActive: boolean }> {
  const converted: Record<string, { normal: number; vip: number; isActive: boolean }> = {};
  
  Object.entries(prices).forEach(([key, value]) => {
    const arabicKey = englishToArabic(key);
    // Remove _VIP suffix if exists (it's now part of the structure)
    const cleanKey = arabicKey.replace(/_VIP$/, '');
    converted[cleanKey] = value;
  });
  
  return converted;
}

/**
 * Convert prices object from Arabic keys to English keys
 * @param prices - Prices object with Arabic keys and new structure { normal, vip, isActive }
 * @returns Prices object with English keys and new structure
 */
export function convertPricesToEnglish(
  prices: Record<string, { normal: number; vip: number; isActive: boolean }>
): Record<string, { normal: number; vip: number; isActive: boolean }> {
  const converted: Record<string, { normal: number; vip: number; isActive: boolean }> = {};
  
  Object.entries(prices).forEach(([key, value]) => {
    const englishKey = arabicToEnglish(key);
    // Remove _VIP suffix if exists (it's now part of the structure)
    const cleanKey = englishKey.replace(/_VIP$/, '');
    converted[cleanKey] = value;
  });
  
  return converted;
}

/**
 * Convert old flat prices structure to new nested structure
 * @param prices - Old structure: { "daily": 5000, "daily_VIP": 7000 }
 * @returns New structure: { "daily": { normal: 5000, vip: 7000, isActive: true } }
 */
export function convertFlatPricesToNested(
  prices: Record<string, number>
): Record<string, { normal: number; vip: number; isActive: boolean }> {
  const converted: Record<string, { normal: number; vip: number; isActive: boolean }> = {};
  const processedTypes = new Set<string>();
  
  Object.entries(prices).forEach(([key, value]) => {
    // Remove _VIP suffix if exists
    let baseKey = key.replace(/_VIP$/, '');
    
    // Convert old format to new format if needed
    if (baseKey === '3_months') {
      baseKey = 'three_months';
    } else if (baseKey === '6_months') {
      baseKey = 'six_months';
    }
    
    if (!processedTypes.has(baseKey)) {
      // Get normal price (check both old and new key formats)
      const normalKey = baseKey;
      const normalKeyOld = baseKey === 'three_months' ? '3_months' : baseKey === 'six_months' ? '6_months' : baseKey;
      const normalPrice = prices[normalKey] || prices[normalKeyOld] || 0;
      
      // Get VIP price (check both old and new key formats)
      const vipKey = `${normalKey}_VIP`;
      const vipKeyOld = `${normalKeyOld}_VIP`;
      const vipPrice = prices[vipKey] || prices[vipKeyOld] || 0;
      
      const isActive = normalPrice > 0 || vipPrice > 0;
      
      converted[baseKey] = {
        normal: normalPrice,
        vip: vipPrice,
        isActive: isActive,
      };
      
      processedTypes.add(baseKey);
    }
  });
  
  return converted;
}

/**
 * Convert new nested prices structure to old flat structure (for backward compatibility)
 * @param prices - New structure: { "daily": { normal: 5000, vip: 7000, isActive: true } }
 * @returns Old structure: { "daily": 5000, "daily_VIP": 7000 }
 */
export function convertNestedPricesToFlat(
  prices: Record<string, { normal: number; vip: number; isActive: boolean }>
): Record<string, number> {
  const converted: Record<string, number> = {};
  
  Object.entries(prices).forEach(([key, value]) => {
    if (value.isActive) {
      if (value.normal > 0) {
        converted[key] = value.normal;
      }
      if (value.vip > 0) {
        converted[`${key}_VIP`] = value.vip;
      }
    }
  });
  
  return converted;
}

/**
 * Get all Arabic subscription type names
 */
export function getArabicSubscriptionTypes(): string[] {
  return Object.values(ENGLISH_TO_ARABIC);
}

/**
 * Get all English subscription type names
 */
export function getEnglishSubscriptionTypes(): string[] {
  return Object.keys(ENGLISH_TO_ARABIC);
}

/**
 * Format price with comma separator every 3 digits
 * @param price - Price number to format
 * @param includeCurrency - Whether to include "IQD" suffix (default: true)
 * @returns Formatted price string (e.g., "50,000 IQD" or "50,000")
 */
export function formatPrice(price: number | string | undefined | null, includeCurrency: boolean = true): string {
  // Handle undefined, null, or empty values
  if (price === undefined || price === null || price === '') {
    return includeCurrency ? '0 IQD' : '0';
  }
  
  // Convert string to number if needed
  const numPrice = typeof price === 'string' ? parseFloat(price) || 0 : Number(price) || 0;
  
  // Format with comma separator
  const formatted = numPrice.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  
  return includeCurrency ? `${formatted} IQD` : formatted;
}

