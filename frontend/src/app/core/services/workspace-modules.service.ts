import { Injectable, signal, effect, inject } from '@angular/core';
import { AuthService } from './auth.service';

export interface WorkspaceModules {
  whatsapp: boolean;
  telegram: boolean;
  appointments: boolean;
  customers: boolean;
  team: boolean;
}

export const DEFAULT_MODULES: WorkspaceModules = {
  whatsapp: true,
  telegram: true,
  appointments: true,
  customers: true,
  team: true,
};

@Injectable({
  providedIn: 'root'
})
export class WorkspaceModulesService {
  private authService = inject(AuthService);

  private modulesState = signal<WorkspaceModules>(DEFAULT_MODULES);
  readonly modules = this.modulesState.asReadonly();

  constructor() {
    this.loadModules();

    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.loadModules();
      }
    });
  }

  private getStorageKey(bizId?: string): string {
    const id = bizId || this.authService.currentUser()?.businessId || 'default';
    return `sr_workspace_modules_${id}`;
  }

  loadModules(): void {
    const bizId = this.authService.currentUser()?.businessId;
    this.modulesState.set(this.getBusinessModules(bizId));
  }

  getBusinessModules(businessId?: string): WorkspaceModules {
    try {
      const raw = localStorage.getItem(this.getStorageKey(businessId));
      if (raw) {
        return { ...DEFAULT_MODULES, ...JSON.parse(raw) };
      }
    } catch {
      // fallback
    }
    return { ...DEFAULT_MODULES };
  }

  setBusinessModules(businessId: string, modules: WorkspaceModules): void {
    try {
      localStorage.setItem(this.getStorageKey(businessId), JSON.stringify(modules));
      if (businessId === this.authService.currentUser()?.businessId) {
        this.modulesState.set({ ...modules });
      }
    } catch {
      // storage unavailable
    }
  }

  setModule(key: keyof WorkspaceModules, enabled: boolean, businessId?: string): void {
    const targetId = businessId || this.authService.currentUser()?.businessId || 'default';
    const current = this.getBusinessModules(targetId);
    const updated = { ...current, [key]: enabled };
    this.setBusinessModules(targetId, updated);
  }

  isWhatsAppEnabled(): boolean {
    return this.modulesState().whatsapp;
  }

  isTelegramEnabled(): boolean {
    return this.modulesState().telegram;
  }

  isAppointmentsEnabled(): boolean {
    return this.modulesState().appointments;
  }

  isCustomersEnabled(): boolean {
    return this.modulesState().customers;
  }

  isTeamEnabled(): boolean {
    return this.modulesState().team;
  }
}
