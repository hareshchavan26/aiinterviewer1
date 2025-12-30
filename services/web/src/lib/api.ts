// API client for microservices communication
export class APIClient {
  private baseURL: string;
  private timeout: number;

  constructor(baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001', timeout = 10000) {
    this.baseURL = baseURL;
    this.timeout = timeout;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timeout');
      }
      throw error;
    }
  }

  // Authentication Service
  async login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(userData: any) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  // Interview Service
  async createSession(config: any) {
    return this.request('/interview/sessions', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  async getSession(sessionId: string) {
    return this.request(`/interview/sessions/${sessionId}`);
  }

  // Reporting Service
  async getReports(userId: string) {
    return this.request(`/reports/user/${userId}`);
  }

  async getReport(reportId: string) {
    return this.request(`/reports/${reportId}`);
  }

  // Progress Service
  async getProgress(userId: string) {
    return this.request(`/progress/user/${userId}`);
  }

  // Billing Service
  async getSubscription(userId: string) {
    return this.request(`/billing/subscription/${userId}`);
  }
}

export const apiClient = new APIClient();