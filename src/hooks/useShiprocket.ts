import { useState, useCallback } from 'react';
import { shiprocketService } from '@/services/shiprocketService';
import { toast } from 'sonner';
import type {
  ServiceabilityParams,
  ServiceabilityResult,
  TrackingResult,
  CreateOrderResult,
  CancelOrderResult,
  ReturnOrderResult,
  ShiprocketError,
} from '@/types/shiprocket';

/**
 * Hook for testing ShipRocket connection
 */
export function useShiprocketConnection() {
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastTestedAt, setLastTestedAt] = useState<Date | null>(null);

  const testConnection = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      await shiprocketService.testConnection();
      setIsConnected(true);
      setLastTestedAt(new Date());
      toast.success('ShipRocket connection successful');
      return true;
    } catch (err) {
      const shiprocketError = err as ShiprocketError;
      setIsConnected(false);
      setError(shiprocketError.error);
      toast.error(shiprocketError.error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    testConnection,
    isLoading,
    isConnected,
    error,
    lastTestedAt,
  };
}

/**
 * Hook for checking delivery serviceability
 */
export function useServiceabilityCheck() {
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<ServiceabilityResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkServiceability = useCallback(async (params: ServiceabilityParams) => {
    setIsChecking(true);
    setError(null);
    setResult(null);

    try {
      const data = await shiprocketService.checkServiceability(params);
      setResult(data);

      if (data.is_serviceable) {
        toast.success(`Delivery available! ${data.courier_count} courier(s) found`);
      } else {
        toast.warning('Delivery not available for this pincode');
      }

      return data;
    } catch (err) {
      const shiprocketError = err as ShiprocketError;
      setError(shiprocketError.error);
      toast.error(shiprocketError.error);
      return null;
    } finally {
      setIsChecking(false);
    }
  }, []);

  const reset = useCallback(() => {
    setResult(null);
    setError(null);
  }, []);

  return {
    checkServiceability,
    isChecking,
    result,
    error,
    reset,
  };
}

/**
 * Hook for tracking shipments
 */
export function useShipmentTracking() {
  const [isTracking, setIsTracking] = useState(false);
  const [tracking, setTracking] = useState<TrackingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const trackShipment = useCallback(async (identifier: { awbCode?: string; shipmentId?: string }) => {
    setIsTracking(true);
    setError(null);

    try {
      const data = await shiprocketService.trackShipment(identifier);
      setTracking(data);
      return data;
    } catch (err) {
      const shiprocketError = err as ShiprocketError;
      setError(shiprocketError.error);
      toast.error(shiprocketError.error);
      return null;
    } finally {
      setIsTracking(false);
    }
  }, []);

  const reset = useCallback(() => {
    setTracking(null);
    setError(null);
  }, []);

  return {
    trackShipment,
    isTracking,
    tracking,
    error,
    reset,
  };
}

/**
 * Hook for creating shipping orders
 */
export function useCreateShipment() {
  const [isCreating, setIsCreating] = useState(false);
  const [result, setResult] = useState<CreateOrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const createShipment = useCallback(async (orderId: string, pickupLocation?: string) => {
    setIsCreating(true);
    setError(null);

    try {
      const data = await shiprocketService.createOrder({ orderId, pickupLocation });
      setResult(data);
      toast.success('Shipment created successfully');
      return data;
    } catch (err) {
      const shiprocketError = err as ShiprocketError;
      setError(shiprocketError.error);
      toast.error(shiprocketError.error);
      return null;
    } finally {
      setIsCreating(false);
    }
  }, []);

  return {
    createShipment,
    isCreating,
    result,
    error,
  };
}

/**
 * Hook for cancelling orders
 */
export function useCancelShipment() {
  const [isCancelling, setIsCancelling] = useState(false);
  const [result, setResult] = useState<CancelOrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancelShipment = useCallback(async (orderId: string) => {
    setIsCancelling(true);
    setError(null);

    try {
      const data = await shiprocketService.cancelOrder({ orderId });
      setResult(data);
      toast.success('Shipment cancelled successfully');
      return data;
    } catch (err) {
      const shiprocketError = err as ShiprocketError;
      setError(shiprocketError.error);
      toast.error(shiprocketError.error);
      return null;
    } finally {
      setIsCancelling(false);
    }
  }, []);

  return {
    cancelShipment,
    isCancelling,
    result,
    error,
  };
}

/**
 * Hook for creating returns
 */
export function useCreateReturn() {
  const [isCreating, setIsCreating] = useState(false);
  const [result, setResult] = useState<ReturnOrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const createReturn = useCallback(async (orderId: string, returnRequestId?: string) => {
    setIsCreating(true);
    setError(null);

    try {
      const data = await shiprocketService.createReturn({ orderId, returnRequestId });
      setResult(data);
      toast.success('Return created successfully');
      return data;
    } catch (err) {
      const shiprocketError = err as ShiprocketError;
      setError(shiprocketError.error);
      toast.error(shiprocketError.error);
      return null;
    } finally {
      setIsCreating(false);
    }
  }, []);

  return {
    createReturn,
    isCreating,
    result,
    error,
  };
}
