import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from '../services/apiService';
import { Platform } from 'react-native';

type ParticipantStatus = 'NOT_STARTED' | 'ACTIVE' | 'COMPLETED' | null;
type StatusListener = (status: ParticipantStatus) => void;

interface Treatment {
  demetricate?: boolean;
  [key: string]: any;
}

const DEMO_IDS = ['922922', '422422'] as const;

class Participant {
  status: ParticipantStatus = null;
  id: string | null = null;
  treatment: Treatment | null = null;
  isPostInstagramLoginSetupFinished = false;

  private listeners: StatusListener[] = [];

  subscribe(listener: StatusListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach(l => l(this.status));
  }

  async init() {
    const [statusStr, idStr, treatmentStr, setupStr] = await Promise.all([
      AsyncStorage.getItem('participantStatus'),
      AsyncStorage.getItem('participantId'),
      AsyncStorage.getItem('treatment'),
      AsyncStorage.getItem('isPostInstagramLoginSetupFinished'),
    ]);

    this.status = (statusStr as ParticipantStatus) || 'NOT_STARTED';
    if (!statusStr) {
      await AsyncStorage.setItem('participantStatus', 'NOT_STARTED');
    }

    this.id = idStr;
    this.treatment = treatmentStr ? JSON.parse(treatmentStr) : null;
    this.isPostInstagramLoginSetupFinished = setupStr === 'TRUE';

    if (!setupStr) {
      await AsyncStorage.setItem('isPostInstagramLoginSetupFinished', 'FALSE');
    }

    // Check if study is over (skip for demo accounts)
    if (this.id && !this.isDemoId(this.id)) {
      this.checkAndHandleIsStudyOver();
    }
  }

  private isDemoId(id: string): boolean {
    return DEMO_IDS.includes(id as any);
  }

  isDemo(): boolean {
    return this.id === '422422';
  }

  private async checkAndHandleIsStudyOver() {
    try {
      const result = await apiService.getParticipantIsStudyOver(this.id!);
      if (result?.isStudyOver) {
        await this.updateStatus('COMPLETED');
      }
    } catch (error) {
      if (__DEV__) console.warn('Failed to check study-over status:', error);
    }
  }

  async authenticate(authcode: string): Promise<void> {
    if (this.isDemoId(authcode)) {
      await this.setId(authcode);
      return;
    }
    try {
      const result = await apiService.authenticate(authcode);
      await this.setId(result.participantId);
    } catch (error: any) {
      throw error;
    }
  }

  async setup(): Promise<void> {
    if (!this.id) return;

    if (this.isDemoId(this.id)) {
      const treatment: Treatment = { demetricate: this.id === '922922' };
      await this.setTreatment(treatment);
      setTimeout(() => this.updateStatus('ACTIVE'), 500);
      return;
    }

    const treatment = await apiService.getParticipantTreatment(this.id);
    await this.setTreatment(treatment);

    const deviceType = Platform.OS as 'ios' | 'android';
    await apiService.participantSetup(this.id, { deviceType });

    setTimeout(() => this.updateStatus('ACTIVE'), 500);
  }

  async postInstagramLoginSetup(instagramId: string, instagramHandle: string): Promise<void> {
    if (this.isPostInstagramLoginSetupFinished || !this.id) return;

    await apiService.updateParticipant(this.id, { instagramId, instagramHandle });
    await this.setIsPostInstagramLoginSetupFinished(true);
  }

  async postLogs(logs: any[]): Promise<void> {
    if (!this.id) return;
    await apiService.postParticipantLogs(this.id, logs);
  }

  shouldDemetricate(): boolean {
    return !!this.treatment?.demetricate;
  }

  getId(): string | null {
    return this.id;
  }

  getStatus(): ParticipantStatus {
    return this.status;
  }

  getIsPostInstagramLoginSetupFinished(): boolean {
    return this.isPostInstagramLoginSetupFinished;
  }

  // --- Private setters ---

  private async setId(id: string) {
    this.id = id;
    await AsyncStorage.setItem('participantId', id);
  }

  private async setTreatment(treatment: Treatment) {
    this.treatment = treatment;
    await AsyncStorage.setItem('treatment', JSON.stringify(treatment));
  }

  private async setIsPostInstagramLoginSetupFinished(value: boolean) {
    this.isPostInstagramLoginSetupFinished = value;
    await AsyncStorage.setItem('isPostInstagramLoginSetupFinished', value ? 'TRUE' : 'FALSE');
  }

  async updateStatus(status: ParticipantStatus) {
    if (status) {
      await AsyncStorage.setItem('participantStatus', status);
    }
    this.status = status;
    this.notify();
  }

  async reset() {
    this.status = null;
    this.id = null;
    this.treatment = null;
    this.isPostInstagramLoginSetupFinished = false;
    await AsyncStorage.multiRemove([
      'participantStatus',
      'participantId',
      'treatment',
      'isPostInstagramLoginSetupFinished',
    ]);
  }
}

const participant = new Participant();
export default participant;
