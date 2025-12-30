// Performance monitoring and analytics
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, number[]> = new Map();

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  // Track API response times
  trackAPICall(endpoint: string, duration: number) {
    const key = `api_${endpoint}`;
    if (!this.metrics.has(key)) {
      this.metrics.set(key, []);
    }
    this.metrics.get(key)!.push(duration);
    
    // Log slow requests
    if (duration > 5000) {
      console.warn(`Slow API call: ${endpoint} took ${duration}ms`);
    }
  }

  // Track page load times
  trackPageLoad(page: string, duration: number) {
    const key = `page_${page}`;
    if (!this.metrics.has(key)) {
      this.metrics.set(key, []);
    }
    this.metrics.get(key)!.push(duration);
  }

  // Track user interactions
  trackInteraction(action: string, component: string) {
    console.log(`User interaction: ${action} on ${component}`);
    // In production, send to analytics service
  }

  // Get performance summary
  getMetrics() {
    const summary: Record<string, any> = {};
    
    for (const [key, values] of this.metrics.entries()) {
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      const max = Math.max(...values);
      const min = Math.min(...values);
      
      summary[key] = {
        average: Math.round(avg),
        max,
        min,
        count: values.length
      };
    }
    
    return summary;
  }

  // Clear old metrics (keep last 100 entries per metric)
  cleanup() {
    for (const [key, values] of this.metrics.entries()) {
      if (values.length > 100) {
        this.metrics.set(key, values.slice(-100));
      }
    }
  }
}

export const monitor = PerformanceMonitor.getInstance();

// Performance tracking hooks
export function usePerformanceTracking() {
  const trackPageLoad = (page: string) => {
    const startTime = performance.now();
    return () => {
      const duration = performance.now() - startTime;
      monitor.trackPageLoad(page, duration);
    };
  };

  const trackInteraction = (action: string, component: string) => {
    monitor.trackInteraction(action, component);
  };

  return { trackPageLoad, trackInteraction };
}