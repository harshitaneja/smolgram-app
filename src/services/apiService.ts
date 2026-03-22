import { SERVER_URL } from '../config';
import axios from 'axios';
import axiosRetry from 'axios-retry';

type ParticipantSetupDetails = {
  deviceType: 'ios' | 'android';
};

interface AuthResult {
  participantId: string;
}

class ApiService {
  private axiosInstance;

  constructor() {
    this.axiosInstance = axios.create({ baseURL: `${SERVER_URL}/api/client/` });
    axiosRetry(this.axiosInstance, { retryDelay: axiosRetry.exponentialDelay });
  }

  async authenticate(authcode: string): Promise<AuthResult> {
    try {
      const response = await this.axiosInstance.post('/authenticate', { authcode });
      return response.data.result;
    } catch (error: any) {
      throw this.normalizeError('authenticate', error);
    }
  }

  async postParticipantLogs(participantId: string, logs: any[]): Promise<void> {
    try {
      await this.axiosInstance.post(`/participant/${participantId}/participantLogs`, logs);
    } catch (error: any) {
      throw this.normalizeError('postParticipantLogs', error);
    }
  }

  async participantSetup(participantId: string, details: ParticipantSetupDetails): Promise<void> {
    try {
      await this.axiosInstance.post(`participant/${participantId}/setup`, details);
    } catch (error: any) {
      throw this.normalizeError('participantSetup', error);
    }
  }

  async getParticipantIsStudyOver(participantId: string): Promise<{ isStudyOver: boolean }> {
    try {
      const response = await this.axiosInstance.get(`/participant/${participantId}/isStudyOver`);
      return response.data;
    } catch (error: any) {
      throw this.normalizeError('getParticipantIsStudyOver', error);
    }
  }

  async updateParticipant(participantId: string, details: Record<string, string>): Promise<void> {
    try {
      await this.axiosInstance.patch(`/participant/${participantId}`, details);
    } catch (error: any) {
      throw this.normalizeError('updateParticipant', error);
    }
  }

  async getParticipantTreatment(participantId: string): Promise<any> {
    try {
      const response = await this.axiosInstance.get(`/participant/${participantId}/treatment`);
      return response.data?.result;
    } catch (error: any) {
      throw this.normalizeError('getParticipantTreatment', error);
    }
  }

  private normalizeError(source: string, error: any): { code: string; source: string; error: any } {
    if (error.response) {
      if (error.response.status === 401) return { code: 'AUTH_FAILURE', source, error };
      if (error.response.status === 404) return { code: 'NOT_FOUND', source, error };
    }
    if (error.message === 'Network Error') return { code: 'NETWORK_ERROR', source, error };
    return { code: 'UNKNOWN_ERROR', source, error };
  }
}

const apiService = new ApiService();
export default apiService;
