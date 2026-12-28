// Utility to determine accurate transaction status from metadata
export interface TransactionMetadata {
  error?: string;
  api_response?: {
    status?: string | boolean | number | null;
    Status?: string | boolean | number | null;
    message?: unknown;
    [key: string]: any;
  };
  [key: string]: any;
}

export type EffectiveStatus = 'completed' | 'pending' | 'failed';

// Provider responses use text, boolean and numeric status codes.
// Ignore structured values rather than calling string methods on them.
function responseText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number'
    ? String(value).toLowerCase()
    : '';
}

/**
 * Determines the real transaction status by checking metadata for API response details
 * This handles cases where the database status is "pending" but the API actually succeeded/failed
 */
export function getEffectiveTransactionStatus(
  dbStatus: string,
  metadata?: TransactionMetadata | null
): EffectiveStatus {
  // If there's an error in metadata, it's actually failed
  if (metadata?.error) {
    return 'failed';
  }
  
  // Check API response for actual status
  const apiResponse = metadata?.api_response;
  if (apiResponse) {
    const apiStatus = responseText(apiResponse.status) || responseText(apiResponse.Status);
    
    // iSquare specific: if there's a new_balance field, the transaction was processed
    if (apiResponse.new_balance !== undefined) {
      return 'completed';
    }
    
    // iSquare specific: if there's an id and reference, transaction was processed
    if (apiResponse.id && apiResponse.reference) {
      return 'completed';
    }
    
    // Success indicators
    if (
      apiStatus === 'successful' || 
      apiStatus === 'success' || 
      apiStatus === 'delivered' ||
      apiStatus === 'completed' ||
      apiStatus === 'approved' ||
      apiStatus === 'true' ||
      apiStatus === '1'
    ) {
      return 'completed';
    }
    
    // Failure indicators
    if (
      apiStatus === 'failed' || 
      apiStatus === 'failure' || 
      apiStatus === 'error' ||
      apiStatus === 'rejected' ||
      apiStatus === 'declined' ||
      apiStatus === 'false' ||
      apiStatus === '0'
    ) {
      return 'failed';
    }
    
    // Check for error messages
    const apiMessage = responseText(apiResponse.message);
    if (apiMessage.includes('error') ||
        apiMessage.includes('failed') ||
        apiMessage.includes('insufficient')) {
      return 'failed';
    }
    
    // If API response exists with no explicit failure, and DB status is pending,
    // it's likely processed (for iSquare "pending" = processing/done)
    if (dbStatus === 'pending' && apiResponse.id) {
      return 'completed';
    }
  }
  
  // Fall back to database status
  if (dbStatus === 'completed') return 'completed';
  if (dbStatus === 'failed') return 'failed';
  return 'pending';
}

/**
 * Get CSS classes for status display
 */
export function getStatusColorClasses(status: EffectiveStatus): {
  text: string;
  bg: string;
} {
  switch (status) {
    case 'completed':
      return { text: 'text-green-600', bg: 'bg-green-100' };
    case 'failed':
      return { text: 'text-red-600', bg: 'bg-red-100' };
    case 'pending':
    default:
      return { text: 'text-yellow-600', bg: 'bg-yellow-100' };
  }
}

/**
 * Get display label for status
 */
export function getStatusLabel(status: EffectiveStatus): string {
  switch (status) {
    case 'completed':
      return 'Completed';
    case 'failed':
      return 'Failed';
    case 'pending':
    default:
      return 'Pending';
  }
}
