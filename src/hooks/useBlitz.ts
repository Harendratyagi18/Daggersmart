import { useState, useCallback } from 'react';
import { blitzService } from '@/services/blitzService';
import { toast } from 'sonner';
import type {
  BlitzTrackingResult,
  BlitzCreateOrderResult,
  BlitzCancelOrderResult,
  BlitzError,
} from '@/types/blitz';

export function useBlitzConnection() {
  const [isLoading, setIsLoading] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastTestedAt, setLastTestedAt] = useState<Date | null>(null);

  const testConnection = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await blitzService.testConnection();
      setIsConnected(true);
      setLastTestedAt(new Date());
      toast.success('BlitzShipz connection successful');
      return true;
    } catch (err) {
      const blitzError = err as BlitzError;
      setIsConnected(false);
      setError(blitzError.error);
      toast.error(blitzError.error);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { testConnection, isLoading, isConnected, error, lastTestedAt };
}

export function useBlitzTracking() {
  const [isTracking, setIsTracking] = useState(false);
  const [tracking, setTracking] = useState<BlitzTrackingResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const trackShipment = useCallback(async (identifier: { orderNumber?: string; awbCode?: string }) => {
    setIsTracking(true);
    setError(null);
    try {
      const data = await blitzService.trackShipment(identifier);
      setTracking(data);
      return data;
    } catch (err) {
      const blitzError = err as BlitzError;
      setError(blitzError.error);
      toast.error(blitzError.error);
      return null;
    } finally {
      setIsTracking(false);
    }
  }, []);

  const reset = useCallback(() => { setTracking(null); setError(null); }, []);

  return { trackShipment, isTracking, tracking, error, reset };
}

export function useBlitzCreateShipment() {
  const [isCreating, setIsCreating] = useState(false);
  const [result, setResult] = useState<BlitzCreateOrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const createShipment = useCallback(async (orderId: string, automation = true) => {
    setIsCreating(true);
    setError(null);
    try {
      const data = await blitzService.createOrder({ orderId, automation });
      setResult(data);
      toast.success('BlitzShipz shipment created successfully');
      return data;
    } catch (err) {
      const blitzError = err as BlitzError;
      const details = typeof blitzError.details === 'string' ? blitzError.details : '';
      const isUnavailable = details.includes('timed out') || details.includes('Connection') || blitzError.error?.includes('temporarily unavailable');
      const friendlyMsg = isUnavailable
        ? 'Service temporarily unavailable. Please try again in a few minutes.'
        : blitzError.error;
      setError(friendlyMsg);
      toast.error(friendlyMsg);
      return null;
    } finally {
      setIsCreating(false);
    }
  }, []);

  return { createShipment, isCreating, result, error };
}

export function useBlitzBulkShipment() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, succeeded: 0, failed: 0 });

  const shipOrders = useCallback(async (orderIds: string[]) => {
    setIsProcessing(true);
    const total = orderIds.length;
    let succeeded = 0;
    let failed = 0;
    setProgress({ current: 0, total, succeeded: 0, failed: 0 });

    for (let i = 0; i < orderIds.length; i++) {
      try {
        await blitzService.createOrder({ orderId: orderIds[i], automation: true });
        succeeded++;
      } catch {
        failed++;
      }
      setProgress({ current: i + 1, total, succeeded, failed });
    }

    if (failed === 0) {
      toast.success(`All ${succeeded} orders shipped successfully`);
    } else {
      toast.warning(`${succeeded} shipped, ${failed} failed out of ${total} orders`);
    }

    setIsProcessing(false);
    return { succeeded, failed };
  }, []);

  return { shipOrders, isProcessing, progress };
}

export function useBlitzCancelShipment() {
  const [isCancelling, setIsCancelling] = useState(false);
  const [result, setResult] = useState<BlitzCancelOrderResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cancelShipment = useCallback(async (orderId: string) => {
    setIsCancelling(true);
    setError(null);
    try {
      const data = await blitzService.cancelOrder({ orderId });
      setResult(data);
      toast.success('BlitzShipz order cancelled');
      return data;
    } catch (err) {
      const blitzError = err as BlitzError;
      setError(blitzError.error);
      toast.error(blitzError.error);
      return null;
    } finally {
      setIsCancelling(false);
    }
  }, []);

  return { cancelShipment, isCancelling, result, error };
}