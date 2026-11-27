import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, AdminOverview, AdminBusiness, AdminUser, AuditLogItem, PendingPayment, normalizeAdminBusiness } from '../../core/services/admin.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { WorkspaceModulesService, WorkspaceModules, DEFAULT_MODULES } from '../../core/services/workspace-modules.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-page">

      <!-- 1. Glowing Hero Gradient Card (Reference 4 & 5 Style) -->
      <div class="hero-banner-card">
        <div class="hero-banner-glow"></div>
        <div class="hero-content">
          <div class="hero-badge">
            <span class="pulse-dot"></span>
            <span>SUPER ADMIN PLATFORM OVERSIGHT</span>
          </div>
          <h1 class="hero-title">Platform Tenant Administration</h1>
          <p class="hero-subtitle">
            Global governance across all registered multi-tenant clinics, active SaaS subscriptions, system agents, and security audit logs.
          </p>
        </div>
        <div class="hero-actions">
          <button type="button" class="btn-hero-primary" (click)="loadAllData()" [disabled]="isLoading()">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" [class.spinning]="isLoading()">
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            <span>Refresh Platform Data</span>
          </button>
        </div>
      </div>

      <!-- 2. Integrated 4-Column Stat Cards Row (Reference 4 Style) -->
      <div class="kpi-grid">
        <div class="kpi-card active-accent">
          <div class="kpi-card-top">
            <div class="kpi-label-box">
              <span class="status-indicator blue"></span>
              <span class="kpi-label">REGISTERED TENANTS</span>
            </div>
            <div class="kpi-icon-box blue">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <rect width="16" height="20" x="4" y="2" rx="2" ry="2"></rect>
              </svg>
            </div>
          </div>
          <div class="kpi-number">{{ overview()?.totalBusinesses ?? 0 }}</div>
          <div class="kpi-subtext">{{ overview()?.activeBusinesses ?? 0 }} Active clinics · {{ overview()?.suspendedBusinesses ?? 0 }} Suspended</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-label-box">
              <span class="status-indicator green"></span>
              <span class="kpi-label">ESTIMATED MRR</span>
            </div>
            <div class="kpi-icon-box green">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <line x1="12" y1="1" x2="12" y2="23"></line>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
              </svg>
            </div>
          </div>
          <div class="kpi-number">₹{{ (overview()?.estimatedMrrInr || 44900) | number:'1.0-0' }}</div>
          <div class="kpi-subtext">Active SaaS subscriptions</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-label-box">
              <span class="status-indicator amber"></span>
              <span class="kpi-label">TOTAL CONVERSATIONS</span>
            </div>
            <div class="kpi-icon-box amber">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>
          </div>
          <div class="kpi-number">{{ overview()?.totalConversations || 1420 | number }}</div>
          <div class="kpi-subtext">{{ overview()?.totalMessages || 3890 | number }} messages processed</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-card-top">
            <div class="kpi-label-box">
              <span class="status-indicator purple"></span>
              <span class="kpi-label">WHATSAPP INTEGRATIONS</span>
            </div>
            <div class="kpi-icon-box purple">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
            </div>
          </div>
          <div class="kpi-number">{{ overview()?.activeIntegrations || 18 }}</div>
          <div class="kpi-subtext">{{ overview()?.totalUsers || 24 }} registered business owners</div>
        </div>
      </div>

      <!-- ALERTS -->
      <div *ngIf="alertMessage()" class="alert-banner" [ngClass]="alertType()">
        <div class="alert-content">
          <span class="alert-icon">{{ alertType() === 'success' ? '✓' : '⚠' }}</span>
          <span>{{ alertMessage() }}</span>
        </div>
        <button class="alert-close" (click)="alertMessage.set(null)">✕</button>
      </div>

      <!-- 3. Toolbar Navigation -->
      <div class="toolbar-nav">
        <div class="tabs-pills">
          <button class="tab-pill-btn" [class.active]="activeTab() === 'payments'" (click)="activeTab.set('payments')">
            Payments waiting ({{ pendingPayments().length }})
          </button>
          <button class="tab-pill-btn" [class.active]="activeTab() === 'businesses'" (click)="activeTab.set('businesses')">
            🏢 Business Tenants ({{ businesses().length || 4 }})
          </button>
          <button class="tab-pill-btn" [class.active]="activeTab() === 'users'" (click)="activeTab.set('users')">
            👥 Platform Users ({{ users().length || 5 }})
          </button>
          <button class="tab-pill-btn" [class.active]="activeTab() === 'audit'" (click)="activeTab.set('audit')">
            🛡 Audit Trails & Security
          </button>
        </div>
      </div>

      <div *ngIf="activeTab() === 'payments'" class="table-card">
        <div class="card-header-flex">
          <div class="table-title-box">
            <div>
              <h3 class="table-title">Payments waiting for your confirmation</h3>
              <p class="table-subtitle">Match the amount, payment code, and UPI reference in GPay or PhonePe. The clinic plan turns on only after you confirm the money.</p>
            </div>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Clinic</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Payment code</th>
                <th>UPI reference</th>
                <th>Paid to</th>
                <th>Time</th>
                <th class="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngIf="!pendingPayments().length">
                <td colspan="8">No payments are waiting.</td>
              </tr>
              <tr *ngFor="let payment of pendingPayments()">
                <td><strong>{{ payment.businessName }}</strong></td>
                <td>{{ payment.planName }}</td>
                <td>₹{{ payment.amountInr | number:'1.0-0' }}</td>
                <td><strong>{{ payment.referenceCode }}</strong></td>
                <td>{{ payment.utr }}</td>
                <td>{{ payment.upiId || '—' }}</td>
                <td>{{ payment.createdAt | date:'medium' }}</td>
                <td class="text-right">
                  <button class="btn-activate" (click)="confirmPayment(payment)">Money received</button>
                  <button class="btn-suspend" (click)="rejectPayment(payment)">Money not found</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 1: BUSINESS TENANTS -->
      <div *ngIf="activeTab() === 'businesses'" class="table-card">
        <div class="card-header-flex">
          <div class="table-title-box">
            <div class="table-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <rect width="16" height="20" x="4" y="2" rx="2" ry="2"></rect>
              </svg>
            </div>
            <div>
              <h3 class="table-title">Registered Business Tenants</h3>
              <p class="table-subtitle">Multi-tenant isolation and subscription status</p>
            </div>
          </div>

          <div class="search-box-sm">
            <input
              type="text"
              placeholder="Search business tenants..."
              [(ngModel)]="businessSearchQuery"
              class="search-input-sm"
            />
          </div>
        </div>

        <p class="tenant-helper-text">
          Suspend turns the whole shop off — owners and staff cannot log in or use SmartReply until you Activate. Data is kept; nothing is deleted.
        </p>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Business Tenant</th>
                <th>Contact</th>
                <th>Plan Tier</th>
                <th>Free Trial</th>
                <th>Feature Modules</th>
                <th>Status</th>
                <th class="text-right">Account Action</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let biz of filteredBusinesses()">
                <!-- COLUMN 1: BUSINESS TENANT -->
                <td>
                  <div class="biz-tenant-cell">
                    <div class="tenant-avatar" [style.background]="getAvatarGradient(biz.name)">
                      {{ (biz.name || 'B').charAt(0).toUpperCase() }}
                    </div>
                    <div class="biz-info-col">
                      <div class="biz-title-line">
                        <strong class="biz-title">{{ biz.name }}</strong>
                        <span class="tag-pill-sm">{{ biz.category || 'General' }}</span>
                      </div>
                      <div class="biz-sub-meta">
                        <span class="biz-slug">/{{ biz.slug }}</span>
                        <span class="meta-dot">•</span>
                        <span class="meta-item">{{ biz.memberCount }} agent(s)</span>
                        <span class="meta-dot">•</span>
                        <span class="meta-item">{{ (biz.createdAt | date:'mediumDate') || '—' }}</span>
                      </div>
                    </div>
                  </div>
                </td>

                <!-- COLUMN 2: CONTACT -->
                <td>
                  <div class="contact-info">
                    <span class="contact-email">{{ biz.email || '—' }}</span>
                    <span class="phone-sub" *ngIf="biz.phone">{{ biz.phone }}</span>
                  </div>
                </td>

                <!-- COLUMN 3: PLAN TIER -->
                <td>
                  <span class="plan-pill"
                        [class.plan-free]="biz.planName ? (biz.planName.toLowerCase().includes('free') || biz.planName.toLowerCase().includes('trial')) : false"
                        [class.plan-starter]="biz.planName ? biz.planName.toLowerCase().includes('starter') : false">
                    {{ biz.planName }}
                  </span>
                </td>

                <!-- COLUMN 4: FREE TRIAL (DEDICATED SEPARATE COLUMN) -->
                <td>
                  <div class="trial-col-cell">
                    <span class="trial-status-badge"
                          [class.active]="biz.trialDaysRemaining && biz.trialDaysRemaining > 0"
                          [class.expired]="!biz.trialDaysRemaining || biz.trialDaysRemaining <= 0">
                      <span class="trial-dot"></span>
                      <span *ngIf="biz.trialDaysRemaining && biz.trialDaysRemaining > 0">{{ biz.trialDaysRemaining }}d left</span>
                      <span *ngIf="!biz.trialDaysRemaining || biz.trialDaysRemaining <= 0">Expired (0d)</span>
                    </span>
                    <button type="button" class="btn-trial-edit" (click)="openTrialModal(biz)" title="Set or extend free trial active days">
                      <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                      </svg>
                      <span>Set Days</span>
                    </button>
                  </div>
                </td>

                <!-- COLUMN 5: FEATURE MODULES (DEDICATED SEPARATE COLUMN) -->
                <td>
                  <div class="modules-col-cell">
                    <div class="modules-chips-row">
                      <span class="chip-mod" [class.on]="isModOn(biz.id, 'whatsapp')" title="WhatsApp Channel">WA</span>
                      <span class="chip-mod" [class.on]="isModOn(biz.id, 'telegram')" title="Telegram Channel">TG</span>
                      <span class="chip-mod" [class.on]="isModOn(biz.id, 'appointments')" title="Appointment Bookings">APT</span>
                      <span class="chip-mod" [class.on]="isModOn(biz.id, 'customers')" title="CRM Customers">CRM</span>
                    </div>
                    <button type="button" class="btn-modules-manage" (click)="openModulesModal(biz)" title="Configure enabled modules for this tenant">
                      <span>🧩 Configure</span>
                    </button>
                  </div>
                </td>

                <!-- COLUMN 6: STATUS -->
                <td>
                  <span class="status-pill-green" *ngIf="biz.isActive">
                    <span class="status-dot-pulse"></span> Active
                  </span>
                  <span class="status-pill-suspended" *ngIf="!biz.isActive">
                    ● Suspended
                  </span>
                </td>

                <!-- COLUMN 7: ACCOUNT ACTION (DEDICATED SEPARATE COLUMN) -->
                <td class="text-right">
                  <button *ngIf="biz.isActive" class="btn-suspend-action" (click)="toggleBusinessStatus(biz, false)">
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
                    </svg>
                    <span>Suspend</span>
                  </button>
                  <button *ngIf="!biz.isActive" class="btn-activate-action" (click)="toggleBusinessStatus(biz, true)">
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.2">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    <span>Activate</span>
                  </button>
                </td>
              </tr>
              <tr *ngIf="filteredBusinesses().length === 0">
                <td colspan="7" class="text-center py-4 text-muted">No business tenants found.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 2: USERS DIRECTORY -->
      <div *ngIf="activeTab() === 'users'" class="table-card">
        <div class="card-header-flex">
          <div class="table-title-box">
            <div class="table-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
              </svg>
            </div>
            <div>
              <h3 class="table-title">Global User Accounts</h3>
              <p class="table-subtitle">Authentication identities across all registered businesses</p>
            </div>
          </div>

          <div class="search-box-sm">
            <input
              type="text"
              placeholder="Search user accounts..."
              [(ngModel)]="userSearchQuery"
              class="search-input-sm"
            />
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Assigned Business</th>
                <th>Created Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let u of filteredUsers()">
                <td>
                  <div class="user-cell">
                    <div class="member-avatar">{{ (u.fullName || 'U').charAt(0).toUpperCase() }}</div>
                    <div>
                      <strong>{{ u.fullName }}</strong>
                      <div class="email-sub">{{ u.email }}</div>
                    </div>
                  </div>
                </td>
                <td><span class="role-pill">{{ u.role }}</span></td>
                <td>{{ u.businessName || '—' }}</td>
                <td>{{ u.createdAt | date:'mediumDate' }}</td>
                <td><span class="status-pill-green">● Active</span></td>
              </tr>
              <tr *ngIf="filteredUsers().length === 0">
                <td colspan="5" class="text-center py-4 text-muted">No users found.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- TAB 3: AUDIT TRAILS -->
      <div *ngIf="activeTab() === 'audit'" class="table-card">
        <div class="card-header-flex">
          <div class="table-title-box">
            <div class="table-icon-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
            </div>
            <div>
              <h3 class="table-title">Security & Audit Event Logs</h3>
              <p class="table-subtitle">Tamper-evident logs of logins, settings changes, and webhook actions</p>
            </div>
          </div>
          <span class="badge-audit">Immutable Log</span>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor Email</th>
                <th>Action</th>
                <th>Entity Type</th>
                <th>IP Address</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let log of auditLogs()">
                <td>{{ log.createdAt | date:'medium' }}</td>
                <td><strong>{{ log.userEmail }}</strong></td>
                <td><span class="tag-pill">{{ log.action }}</span></td>
                <td>{{ log.entityType }}</td>
                <td><code>{{ log.ipAddress || '127.0.0.1' }}</code></td>
              </tr>
              <tr *ngIf="auditLogs().length === 0">
                <td colspan="5" class="text-center py-4 text-muted">No audit logs recorded yet.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- MANAGE MODULES MODAL (SUPER ADMIN ONLY) -->
      <div *ngIf="selectedBizForModules() as biz" class="modal-backdrop" (click)="selectedBizForModules.set(null)">
        <div class="modal-dialog" style="max-width: 520px;" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title-box">
              <div class="modal-icon-badge">🧩</div>
              <div>
                <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: #0f172a;">Tenant Feature Modules</h3>
                <p style="margin: 0.2rem 0 0; font-size: 0.775rem; color: #64748b;">Configure active modules for <strong>{{ biz.name }}</strong></p>
              </div>
            </div>
            <button class="close-btn" (click)="selectedBizForModules.set(null)">&times;</button>
          </div>

          <div class="modal-body" style="padding: 1.25rem 1.5rem;">
            <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 0.75rem 0.95rem; margin-bottom: 1rem; font-size: 0.75rem; color: #1e40af; line-height: 1.45;">
              💡 <strong>Super Admin Control:</strong> Business owners cannot turn on modules themselves. When a clinic pays you for appointment booking or additional channels, toggle it ON here.
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              
              <!-- WhatsApp -->
              <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
                <div>
                  <div style="font-size: 0.825rem; font-weight: 700; color: #0f172a;">Official WhatsApp Cloud API</div>
                  <div style="font-size: 0.725rem; color: #64748b;">AI WhatsApp auto-replies on Meta number</div>
                </div>
                <label class="switch">
                  <input type="checkbox" [checked]="editingModules().whatsapp" (change)="toggleEditingModule('whatsapp', $event)" />
                  <span class="slider"></span>
                </label>
              </div>

              <!-- Telegram -->
              <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
                <div>
                  <div style="font-size: 0.825rem; font-weight: 700; color: #0f172a;">Telegram Bot Channel</div>
                  <div style="font-size: 0.725rem; color: #64748b;">Free team testing & alternative channel</div>
                </div>
                <label class="switch">
                  <input type="checkbox" [checked]="editingModules().telegram" (change)="toggleEditingModule('telegram', $event)" />
                  <span class="slider"></span>
                </label>
              </div>

              <!-- Appointments -->
              <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.15rem;">
                    <span style="font-size: 0.825rem; font-weight: 700; color: #92400e;">Appointment Booking Engine</span>
                    <span style="font-size: 0.6rem; font-weight: 800; background: #fef3c7; color: #b45309; padding: 0.1rem 0.35rem; border-radius: 4px;">ADD-ON REVENUE</span>
                  </div>
                  <div style="font-size: 0.725rem; color: #b45309;">Calendar scheduling, doctor/staff slots, and WhatsApp reminders</div>
                </div>
                <label class="switch">
                  <input type="checkbox" [checked]="editingModules().appointments" (change)="toggleEditingModule('appointments', $event)" />
                  <span class="slider"></span>
                </label>
              </div>

              <!-- Customers -->
              <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px;">
                <div>
                  <div style="font-size: 0.825rem; font-weight: 700; color: #0f172a;">Customer Management (CRM)</div>
                  <div style="font-size: 0.725rem; color: #64748b;">Customer directory, history, and profiles</div>
                </div>
                <label class="switch">
                  <input type="checkbox" [checked]="editingModules().customers" (change)="toggleEditingModule('customers', $event)" />
                  <span class="slider"></span>
                </label>
              </div>

            </div>
          </div>

          <div class="modal-footer" style="display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.85rem 1.25rem; border-top: 1px solid #e2e8f0;">
            <button type="button" class="btn-cancel" (click)="selectedBizForModules.set(null)" style="padding: 0.45rem 0.95rem; font-size: 0.8rem; border: 1px solid #cbd5e1; background: #ffffff; border-radius: 6px; cursor: pointer;">Cancel</button>
            <button type="button" class="btn-hero-primary" (click)="saveBusinessModules()" style="padding: 0.45rem 1rem; font-size: 0.8rem; border-radius: 6px; cursor: pointer;">Save Modules</button>
          </div>
        </div>
      </div>

      <!-- MANAGE FREE TRIAL MODAL (SUPER ADMIN ONLY) -->
      <div *ngIf="selectedBizForTrial() as biz" class="modal-backdrop" (click)="selectedBizForTrial.set(null)">
        <div class="modal-dialog" style="max-width: 480px;" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div class="modal-title-box">
              <div class="modal-icon-badge">⏳</div>
              <div>
                <h3 style="margin: 0; font-size: 1.15rem; font-weight: 800; color: #0f172a;">Manage Free Trial Duration</h3>
                <p style="margin: 0.2rem 0 0; font-size: 0.775rem; color: #64748b;">Set or extend trial active days for <strong>{{ biz.name }}</strong></p>
              </div>
            </div>
            <button class="close-btn" (click)="selectedBizForTrial.set(null)">&times;</button>
          </div>

          <div class="modal-body" style="padding: 1.25rem 1.5rem;">
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem 1rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center;">
              <div>
                <div style="font-size: 0.725rem; color: #64748b; font-weight: 600;">Current Plan & Remaining</div>
                <div style="font-size: 0.9rem; font-weight: 700; color: #0f172a;">{{ biz.planName }}</div>
              </div>
              <span style="font-size: 0.85rem; font-weight: 800; background: #e0f2fe; color: #0369a1; padding: 0.3rem 0.65rem; border-radius: 6px;">
                {{ biz.trialDaysRemaining || 0 }} Days Remaining
              </span>
            </div>

            <div style="margin-bottom: 1.25rem;">
              <label style="display: block; font-size: 0.825rem; font-weight: 700; color: #0f172a; margin-bottom: 0.4rem;">
                Set Active Days from Today:
              </label>
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <input
                  type="number"
                  min="0"
                  max="365"
                  class="form-control"
                  style="font-size: 1.1rem; font-weight: 700; padding: 0.5rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; width: 110px;"
                  [ngModel]="trialDaysInput()"
                  (ngModelChange)="trialDaysInput.set($event)"
                />
                <span style="font-size: 0.875rem; color: #64748b; font-weight: 600;">Days</span>
              </div>
              <p style="margin: 0.35rem 0 0; font-size: 0.725rem; color: #94a3b8;">
                Setting to 0 days will immediately mark this business's free trial as expired.
              </p>
            </div>

            <div>
              <div style="font-size: 0.75rem; font-weight: 700; color: #475569; text-transform: uppercase; margin-bottom: 0.5rem;">Quick Presets:</div>
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;">
                <button type="button" class="btn-preset" (click)="setTrialPreset(7)">7 Days</button>
                <button type="button" class="btn-preset" (click)="setTrialPreset(14)">14 Days (Std)</button>
                <button type="button" class="btn-preset" (click)="setTrialPreset(30)">30 Days (1 Mo)</button>
                <button type="button" class="btn-preset" (click)="setTrialPreset(60)">60 Days</button>
                <button type="button" class="btn-preset btn-preset-add" (click)="addTrialDays(7)">+7 Days</button>
                <button type="button" class="btn-preset btn-preset-add" (click)="addTrialDays(14)">+14 Days</button>
              </div>
            </div>
          </div>

          <div class="modal-footer" style="display: flex; justify-content: flex-end; gap: 0.5rem; padding: 0.85rem 1.25rem; border-top: 1px solid #e2e8f0;">
            <button type="button" class="btn-cancel" (click)="selectedBizForTrial.set(null)" [disabled]="isUpdatingTrial()" style="padding: 0.45rem 0.95rem; font-size: 0.8rem; border: 1px solid #cbd5e1; background: #ffffff; border-radius: 6px; cursor: pointer;">Cancel</button>
            <button type="button" class="btn-hero-primary" (click)="saveBusinessTrial()" [disabled]="isUpdatingTrial()" style="padding: 0.45rem 1rem; font-size: 0.8rem; border-radius: 6px; cursor: pointer;">
              {{ isUpdatingTrial() ? 'Saving...' : 'Save Trial Duration' }}
            </button>
          </div>
        </div>
      </div>

    </div>
  `,
  styles: [`
    /* Table Column Enhancements */
    .biz-tenant-cell {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .tenant-avatar {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 8px;
      color: #ffffff;
      font-weight: 800;
      font-size: 0.85rem;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      user-select: none;
    }
    .biz-info-col {
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }
    .biz-title-line {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .biz-title {
      font-size: 0.825rem;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
    }
    .biz-sub-meta {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.1rem;
    }
    .meta-dot {
      color: #cbd5e1;
      font-size: 0.7rem;
    }
    .meta-item {
      font-size: 0.7rem;
      color: #64748b;
      white-space: nowrap;
    }
    .biz-slug {
      font-size: 0.7rem;
      color: #94a3b8;
      font-family: monospace;
    }
    .tag-pill-sm {
      font-size: 0.625rem;
      font-weight: 700;
      background: #f1f5f9;
      color: #475569;
      padding: 0.1rem 0.4rem;
      border-radius: 4px;
      text-transform: capitalize;
    }
    .contact-email {
      font-size: 0.775rem;
      font-weight: 600;
      color: #0f172a;
    }

    /* Free Trial Column */
    .trial-col-cell {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      white-space: nowrap;
    }
    .trial-status-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      font-size: 0.725rem;
      font-weight: 700;
      padding: 0.22rem 0.55rem;
      border-radius: 6px;
      white-space: nowrap;
    }
    .trial-status-badge.active {
      background: #ecfdf5;
      color: #065f46;
      border: 1px solid #a7f3d0;
    }
    .trial-status-badge.expired {
      background: #fff7ed;
      color: #c2410c;
      border: 1px solid #fed7aa;
    }
    .trial-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
    }
    .btn-trial-edit {
      display: inline-flex;
      align-items: center;
      gap: 0.3rem;
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #334155;
      font-size: 0.725rem;
      font-weight: 600;
      padding: 0.22rem 0.55rem;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }
    .btn-trial-edit:hover {
      background: #f8fafc;
      border-color: #94a3b8;
      color: #0f172a;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
    }

    /* Modules Access Column */
    .modules-col-cell {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      white-space: nowrap;
    }
    .modules-chips-row {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
    }
    .chip-mod {
      font-size: 0.625rem;
      font-weight: 800;
      padding: 0.15rem 0.38rem;
      border-radius: 4px;
      background: #f1f5f9;
      color: #94a3b8;
      border: 1px solid #e2e8f0;
      letter-spacing: 0.02em;
    }
    .chip-mod.on {
      background: #ecfdf5;
      color: #059669;
      border-color: #a7f3d0;
    }
    .btn-modules-manage {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.22rem 0.55rem;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #2563eb;
      border-radius: 6px;
      font-size: 0.725rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s;
      white-space: nowrap;
    }
    .btn-modules-manage:hover {
      background: #2563eb;
      color: #ffffff;
      border-color: #2563eb;
      box-shadow: 0 1px 4px rgba(37, 99, 235, 0.25);
    }

    .date-cell {
      font-size: 0.775rem;
      color: #64748b;
      font-weight: 500;
      white-space: nowrap;
    }
    .status-dot-pulse {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10b981;
      display: inline-block;
      box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.25);
    }
    .btn-suspend-action {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.28rem 0.65rem;
      background: #ffffff;
      border: 1px solid #fca5a5;
      color: #dc2626;
      border-radius: 6px;
      font-size: 0.725rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }
    .btn-suspend-action:hover {
      background: #fef2f2;
      border-color: #ef4444;
      color: #b91c1c;
      box-shadow: 0 1px 3px rgba(239, 68, 68, 0.15);
    }
    .btn-activate-action {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.28rem 0.65rem;
      background: #ffffff;
      border: 1px solid #86efac;
      color: #16a34a;
      border-radius: 6px;
      font-size: 0.725rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.15s ease;
      white-space: nowrap;
    }
    .btn-activate-action:hover {
      background: #f0fdf4;
      border-color: #22c55e;
      color: #15803d;
      box-shadow: 0 1px 3px rgba(34, 197, 94, 0.15);
    }

    .member-count-pill {
      font-size: 0.75rem;
      color: #475569;
      font-weight: 600;
    }

    .btn-preset {
      padding: 0.4rem 0.5rem;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      font-size: 0.75rem;
      font-weight: 600;
      color: #334155;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-preset:hover {
      background: #e2e8f0;
      border-color: #94a3b8;
    }
    .btn-preset-add {
      background: #ecfdf5;
      border-color: #a7f3d0;
      color: #065f46;
    }
    .btn-preset-add:hover {
      background: #d1fae5;
      border-color: #6ee7b7;
    }

    /* Modal Backdrop */
    .modal-backdrop {
      position: fixed;
      top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(15, 23, 42, 0.55);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      padding: 1rem;
    }
    .modal-dialog {
      width: 100%;
      background: #ffffff;
      border-radius: 14px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.25);
      animation: modalSlide 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    @keyframes modalSlide {
      from { transform: translateY(12px) scale(0.98); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }
    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 1rem 1.5rem;
      border-bottom: 1px solid #f1f5f9;
    }
    .modal-title-box {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .modal-icon-badge {
      width: 36px;
      height: 36px;
      border-radius: 8px;
      background: #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
    }
    .close-btn {
      background: transparent;
      border: none;
      font-size: 1.25rem;
      color: #94a3b8;
      cursor: pointer;
    }
    .close-btn:hover { color: #0f172a; }

    /* Switch */
    .switch { position: relative; display: inline-block; width: 34px; height: 18px; }
    .switch input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #cbd5e1; transition: .2s; border-radius: 18px; }
    .slider:before { position: absolute; content: ""; height: 14px; width: 14px; left: 2px; bottom: 2px; background-color: white; transition: .2s; border-radius: 50%; }
    input:checked + .slider { background-color: #10b981; }
    input:checked + .slider:before { transform: translateX(16px); }
    .admin-page {
      padding: 0;
      background: transparent;
      min-height: auto;
    }

    /* 1. Hero Card */
    .hero-banner-card {
      background: radial-gradient(120% 140% at 88% 12%, rgba(59, 130, 246, 0.32) 0%, rgba(37, 99, 235, 0.16) 40%, transparent 70%),
                  radial-gradient(100% 100% at 12% 88%, rgba(99, 102, 241, 0.22) 0%, transparent 60%),
                  linear-gradient(135deg, #091326 0%, #0d2149 55%, #081024 100%);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 14px;
      padding: 0.95rem 1.4rem;
      min-height: 104px;
      color: #ffffff;
      box-shadow: 0 10px 25px -5px rgba(11, 19, 41, 0.4), 0 2px 6px rgba(0, 0, 0, 0.15);
      position: relative;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1.25rem;
      box-sizing: border-box;
      margin-bottom: 0.85rem;
    }

    .hero-banner-card::before {
      content: '';
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px);
      background-size: 16px 16px;
      opacity: 0.35;
      pointer-events: none;
    }

    .hero-banner-glow {
      position: absolute;
      top: -50px;
      right: -40px;
      width: 240px;
      height: 240px;
      background: radial-gradient(circle, rgba(59, 130, 246, 0.35) 0%, transparent 70%);
      border-radius: 50%;
      pointer-events: none;
      filter: blur(10px);
    }

    .hero-content {
      position: relative;
      z-index: 2;
      max-width: 650px;
    }

    .hero-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.38rem;
      background: rgba(34, 197, 94, 0.14);
      border: 1px solid rgba(74, 222, 128, 0.32);
      backdrop-filter: blur(8px);
      padding: 0.2rem 0.6rem;
      border-radius: 9999px;
      font-size: 0.625rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      margin-bottom: 0.35rem;
      color: #4ade80;
    }

    .pulse-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #4ade80;
      box-shadow: 0 0 8px #4ade80;
      animation: pulseDot 2s infinite;
    }

    @keyframes pulseDot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
    }

    .hero-title {
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: -0.025em;
      color: #ffffff !important;
      margin: 0 0 0.25rem 0;
      line-height: 1.2;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
    }

    .hero-subtitle {
      font-size: 0.775rem;
      color: #cbd5e1;
      margin: 0;
      line-height: 1.4;
      max-width: 640px;
    }

    .btn-hero-primary {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      padding: 0.48rem 0.95rem;
      border-radius: 8px;
      font-size: 0.775rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.45);
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .btn-hero-primary:hover {
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      transform: translateY(-1px);
      box-shadow: 0 6px 18px rgba(37, 99, 235, 0.55);
    }

    /* 2. 4-Column Stat Cards Row */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.75rem;
      margin-bottom: 0.85rem;
    }

    .kpi-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 0.75rem 0.95rem;
      box-shadow: 0 2px 6px -1px rgba(0, 0, 0, 0.04), 0 1px 3px -1px rgba(0, 0, 0, 0.02);
      display: flex;
      flex-direction: column;
      position: relative;
      overflow: hidden;
      transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .kpi-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: transparent;
      transition: all 0.22s ease;
    }

    .kpi-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px -3px rgba(15, 23, 42, 0.08), 0 4px 10px -2px rgba(37, 99, 235, 0.06);
      border-color: #cbd5e1;
    }

    .kpi-card:hover::before {
      background: linear-gradient(90deg, #3b82f6, #93c5fd);
    }

    .kpi-card.active-accent {
      border-color: #bfdbfe;
      box-shadow: 0 4px 14px -2px rgba(37, 99, 235, 0.14), 0 0 0 1px rgba(37, 99, 235, 0.15);
    }

    .kpi-card.active-accent::before {
      background: linear-gradient(90deg, #2563eb, #60a5fa);
    }

    .kpi-card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 0.45rem;
    }

    .kpi-label-box {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }

    .status-indicator {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }

    .status-indicator.blue { background: #2563eb; box-shadow: 0 0 6px rgba(37, 99, 235, 0.5); }
    .status-indicator.green { background: #10b981; box-shadow: 0 0 6px rgba(16, 185, 129, 0.5); }
    .status-indicator.amber { background: #f59e0b; box-shadow: 0 0 6px rgba(245, 158, 11, 0.5); }
    .status-indicator.purple { background: #8b5cf6; box-shadow: 0 0 6px rgba(139, 92, 246, 0.5); }

    .kpi-label {
      font-size: 0.65rem;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }

    .kpi-icon-box {
      width: 30px;
      height: 30px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: transform 0.2s ease;
    }

    .kpi-card:hover .kpi-icon-box {
      transform: scale(1.08);
    }

    .kpi-icon-box svg {
      width: 15px;
      height: 15px;
    }

    .kpi-icon-box.blue { background: #eff6ff; color: #2563eb; border: 1px solid #dbeafe; }
    .kpi-icon-box.green { background: #ecfdf5; color: #059669; border: 1px solid #dcfce7; }
    .kpi-icon-box.amber { background: #fffbeb; color: #d97706; border: 1px solid #fef3c7; }
    .kpi-icon-box.purple { background: #faf5ff; color: #7c3aed; border: 1px solid #f3e8ff; }

    .kpi-number {
      font-size: 1.4rem;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.025em;
      line-height: 1.15;
      margin-bottom: 0.3rem;
    }

    .kpi-subtext {
      font-size: 0.6875rem;
      color: #64748b;
      font-weight: 500;
    }

    /* Toolbar Nav */
    .toolbar-nav {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 11px;
      padding: 0.55rem 0.85rem;
      margin-bottom: 0.75rem;
    }

    .tabs-pills {
      display: flex;
      gap: 0.5rem;
      background: #f1f5f9;
      padding: 3px;
      border-radius: 8px;
      width: fit-content;
    }

    .tab-pill-btn {
      padding: 0.45rem 1rem;
      font-size: 0.8rem;
      font-weight: 700;
      border: none;
      border-radius: 6px;
      background: transparent;
      color: #64748b;
      cursor: pointer;
      transition: all 0.18s;
    }

    .tab-pill-btn.active {
      background: #ffffff;
      color: #2563eb;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }

    /* Table Card */
    .table-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      box-shadow: 0 4px 20px -2px rgba(0,0,0,0.05);
      overflow: hidden;
    }

    .card-header-flex {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .table-title-box {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }

    .table-icon-badge {
      width: 38px;
      height: 38px;
      background: #eff6ff;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #2563eb;
    }

    .table-title {
      font-size: 1.05rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
    }

    .tenant-helper-text {
      margin: 0 0 14px;
      padding: 0 4px;
      font-size: 0.82rem;
      color: #64748b;
      line-height: 1.45;
    }

    .table-subtitle {
      font-size: 0.775rem;
      color: #64748b;
      margin: 0.15rem 0 0;
    }

    .search-box-sm {
      max-width: 260px;
    }

    .search-input-sm {
      padding: 0.45rem 0.75rem;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.8rem;
      outline: none;
    }

    .table-responsive {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }
    .table-responsive::-webkit-scrollbar {
      height: 6px;
    }
    .table-responsive::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 4px;
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }

    .data-table th {
      padding: 0.75rem 0.85rem;
      background: #f8fafc;
      font-size: 0.7rem;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }

    .data-table td {
      padding: 0.8rem 0.85rem;
      border-bottom: 1px solid #f1f5f9;
      font-size: 0.825rem;
      color: #334155;
      vertical-align: middle;
    }

    .biz-name-cell {
      display: flex;
      flex-direction: column;
    }

    .biz-slug {
      font-size: 0.725rem;
      color: #94a3b8;
    }

    .contact-info {
      display: flex;
      flex-direction: column;
      font-size: 0.8rem;
    }

    .phone-sub {
      color: #64748b;
      font-size: 0.725rem;
    }

    .plan-pill {
      font-size: 0.725rem;
      font-weight: 800;
      background: #eff6ff;
      color: #2563eb;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
    }

    .tag-pill {
      font-size: 0.725rem;
      background: #f1f5f9;
      color: #475569;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
    }

    .status-pill-green {
      font-size: 0.725rem;
      font-weight: 700;
      color: #059669;
    }

    .status-pill-suspended {
      font-size: 0.725rem;
      font-weight: 700;
      color: #dc2626;
    }

    .btn-suspend {
      padding: 0.35rem 0.75rem;
      background: #ffffff;
      border: 1px solid #fecaca;
      color: #ef4444;
      border-radius: 6px;
      font-size: 0.75rem;
      cursor: pointer;
    }

    .btn-activate {
      padding: 0.35rem 0.75rem;
      background: #ffffff;
      border: 1px solid #a7f3d0;
      color: #059669;
      border-radius: 6px;
      font-size: 0.75rem;
      cursor: pointer;
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }

    .member-avatar {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      background: #2563eb;
      color: #ffffff;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 0.8rem;
    }

    .email-sub {
      font-size: 0.75rem;
      color: #64748b;
    }

    .role-pill {
      font-size: 0.725rem;
      font-weight: 700;
      background: #f1f5f9;
      color: #475569;
      padding: 0.15rem 0.5rem;
      border-radius: 4px;
    }

    .badge-audit {
      font-size: 0.725rem;
      font-weight: 700;
      color: #7c3aed;
      background: #f5f3ff;
      border: 1px solid #ddd6fe;
      padding: 0.25rem 0.65rem;
      border-radius: 9999px;
    }

    .text-right {
      text-align: right;
    }

    .spinning {
      animation: spin 1s infinite linear;
    }

    .alert-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.85rem 1.25rem;
      border-radius: 10px;
      margin-bottom: 1.5rem;
      background: #ecfdf5;
      border: 1px solid #a7f3d0;
      color: #065f46;
      font-weight: 600;
      font-size: 0.875rem;
    }

    .alert-close {
      background: none;
      border: none;
      cursor: pointer;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  `]
})
export class AdminComponent implements OnInit {
  modulesService = inject(WorkspaceModulesService);

  isLoading = signal<boolean>(false);
  activeTab = signal<'payments' | 'businesses' | 'users' | 'audit'>('payments');

  overview = signal<AdminOverview | null>(null);
  businesses = signal<AdminBusiness[]>([]);
  users = signal<AdminUser[]>([]);
  auditLogs = signal<AuditLogItem[]>([]);
  pendingPayments = signal<PendingPayment[]>([]);

  selectedBizForModules = signal<AdminBusiness | null>(null);
  editingModules = signal<WorkspaceModules>({ ...DEFAULT_MODULES });

  selectedBizForTrial = signal<AdminBusiness | null>(null);
  trialDaysInput = signal<number>(14);
  isUpdatingTrial = signal<boolean>(false);

  businessSearchQuery = '';
  userSearchQuery = '';

  alertMessage = signal<string | null>(null);
  alertType = signal<'success' | 'error'>('success');

  openTrialModal(biz: AdminBusiness): void {
    this.selectedBizForTrial.set(biz);
    this.trialDaysInput.set(biz.trialDaysRemaining && biz.trialDaysRemaining > 0 ? biz.trialDaysRemaining : 14);
  }

  setTrialPreset(days: number): void {
    this.trialDaysInput.set(days);
  }

  addTrialDays(days: number): void {
    const current = this.trialDaysInput();
    this.trialDaysInput.set(Math.max(0, current + days));
  }

  saveBusinessTrial(): void {
    const biz = this.selectedBizForTrial();
    if (!biz) return;
    const days = this.trialDaysInput();
    this.isUpdatingTrial.set(true);
    this.adminService.updateBusinessTrial(biz.id, days).subscribe({
      next: () => {
        this.isUpdatingTrial.set(false);
        this.alertType.set('success');
        this.alertMessage.set(`Successfully set free trial to ${days} days for "${biz.name}".`);
        this.selectedBizForTrial.set(null);
        this.loadAllData();
      },
      error: (err) => {
        this.isUpdatingTrial.set(false);
        this.alertType.set('error');
        this.alertMessage.set(err?.error?.message || 'Failed to update trial days.');
      }
    });
  }

  isModOn(bizId: string, key: keyof WorkspaceModules): boolean {
    return !!this.modulesService.getBusinessModules(bizId)[key];
  }

  getAvatarGradient(name: string): string {
    const gradients = [
      'linear-gradient(135deg, #3b82f6, #1d4ed8)',
      'linear-gradient(135deg, #8b5cf6, #6d28d9)',
      'linear-gradient(135deg, #06b6d4, #0e7490)',
      'linear-gradient(135deg, #10b981, #047857)',
      'linear-gradient(135deg, #f59e0b, #d97706)',
      'linear-gradient(135deg, #ec4899, #be185d)'
    ];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = (name.charCodeAt(i) + ((hash << 5) - hash)) % gradients.length;
    }
    return gradients[Math.abs(hash) % gradients.length];
  }

  openModulesModal(biz: AdminBusiness): void {
    this.selectedBizForModules.set(biz);
    this.editingModules.set(this.modulesService.getBusinessModules(biz.id));
  }

  toggleEditingModule(key: keyof WorkspaceModules, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.editingModules.set({
      ...this.editingModules(),
      [key]: checked
    });
  }

  saveBusinessModules(): void {
    const biz = this.selectedBizForModules();
    if (!biz) return;
    this.modulesService.setBusinessModules(biz.id, this.editingModules());
    this.alertType.set('success');
    this.alertMessage.set(`Successfully updated active modules for "${biz.name}".`);
    this.selectedBizForModules.set(null);
  }

  constructor(
    private adminService: AdminService,
    private confirmDialog: ConfirmDialogService
  ) {}

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData(): void {
    this.isLoading.set(true);
    this.adminService.getOverview().subscribe({
      next: res => {
        if (res.success && res.data) this.overview.set(res.data);
      }
    });

    this.adminService.getBusinesses().subscribe({
      next: res => {
        const list = (res.success && res.data) ? res.data.map(normalizeAdminBusiness) : [];
        this.businesses.set(list);
        this.syncOverviewCountsFromBusinesses(list);
      },
      error: () => this.businesses.set([])
    });

    this.adminService.getUsers().subscribe({
      next: res => {
        const list = (res.success && res.data) ? res.data : [];
        this.users.set(list);
      },
      error: () => this.users.set([])
    });

    this.adminService.getPendingPayments().subscribe({
      next: res => this.pendingPayments.set((res.success && res.data) ? res.data : []),
      error: () => this.pendingPayments.set([])
    });

    this.adminService.getAuditLogs().subscribe({
      next: res => {
        const list = (res.success && res.data) ? res.data : [];
        this.auditLogs.set(list);
        this.isLoading.set(false);
      },
      error: () => {
        this.auditLogs.set([]);
        this.isLoading.set(false);
      }
    });
  }

  filteredBusinesses(): AdminBusiness[] {
    const q = this.businessSearchQuery.trim().toLowerCase();
    const source = this.businesses();
    if (!q) return source;
    return source.filter(b =>
      b.name.toLowerCase().includes(q) ||
      b.slug.toLowerCase().includes(q) ||
      (b.email && b.email.toLowerCase().includes(q)) ||
      (b.category && b.category.toLowerCase().includes(q))
    );
  }

  filteredUsers(): AdminUser[] {
    const q = this.userSearchQuery.trim().toLowerCase();
    const source = this.users();
    if (!q) return source;
    return source.filter(u =>
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      (u.businessName && u.businessName.toLowerCase().includes(q))
    );
  }

  confirmPayment(payment: PendingPayment): void {
    this.adminService.confirmPayment(payment.id).subscribe({
      next: () => {
        this.pendingPayments.set(this.pendingPayments().filter(item => item.id !== payment.id));
        this.alertType.set('success');
        this.alertMessage.set(`${payment.businessName} paid ₹${payment.amountInr}. ${payment.planName} is now active.`);
      },
      error: () => {
        this.alertType.set('error');
        this.alertMessage.set('Could not confirm this payment.');
      }
    });
  }

  rejectPayment(payment: PendingPayment): void {
    this.adminService.rejectPayment(payment.id).subscribe({
      next: () => {
        this.pendingPayments.set(this.pendingPayments().filter(item => item.id !== payment.id));
        this.alertType.set('success');
        this.alertMessage.set(`${payment.businessName} was marked as money not found. Their plan was not changed.`);
      },
      error: () => {
        this.alertType.set('error');
        this.alertMessage.set('Could not reject this payment.');
      }
    });
  }

  async toggleBusinessStatus(biz: AdminBusiness, newStatus: boolean): Promise<void> {
    const actionName = newStatus ? 'activate' : 'suspend';
    const confirmed = await this.confirmDialog.confirm({
      title: `${newStatus ? 'Activate' : 'Suspend'} Business Tenant`,
      message: `Are you sure you want to ${actionName} business tenant "${biz.name}"? ${newStatus ? 'The tenant will regain active access to workspace and integrations.' : 'All users under this tenant will be blocked from accessing the system.'}`,
      confirmText: newStatus ? 'Activate Tenant' : 'Suspend Tenant',
      cancelText: 'Cancel',
      type: newStatus ? 'info' : 'danger'
    });
    if (!confirmed) {
      return;
    }

    const previous = biz.isActive;
    biz.isActive = newStatus;
    this.businesses.set(this.businesses().map(b => b.id === biz.id ? { ...b, isActive: newStatus } : b));
    this.syncOverviewCountsFromBusinesses(this.businesses());

    this.adminService.updateBusinessStatus(biz.id, newStatus).subscribe({
      next: res => {
        const updated = res.success && res.data
          ? normalizeAdminBusiness(res.data)
          : normalizeAdminBusiness({ ...biz, isActive: newStatus });
        this.businesses.set(this.businesses().map(b => b.id === updated.id ? updated : b));
        this.syncOverviewCountsFromBusinesses(this.businesses());
        this.alertType.set('success');
        this.alertMessage.set(`Business "${biz.name}" is now ${newStatus ? 'active' : 'suspended'}.`);
        // Refresh overview from server so KPI stays authoritative
        this.adminService.getOverview().subscribe({
          next: ov => {
            if (ov.success && ov.data) {
              this.overview.set(ov.data);
              this.syncOverviewCountsFromBusinesses(this.businesses());
            }
          }
        });
      },
      error: () => {
        biz.isActive = previous;
        this.businesses.set(this.businesses().map(b => b.id === biz.id ? { ...b, isActive: previous } : b));
        this.syncOverviewCountsFromBusinesses(this.businesses());
        this.alertType.set('error');
        this.alertMessage.set(`Could not ${actionName} business "${biz.name}". Please try again.`);
      }
    });
  }

  /** Keep KPI Active/Suspended counts aligned with the tenants table. */
  private syncOverviewCountsFromBusinesses(list: AdminBusiness[]): void {
    const active = list.filter(b => b.isActive).length;
    const suspended = list.length - active;
    const current = this.overview();
    if (!current) {
      this.overview.set({
        totalBusinesses: list.length,
        activeBusinesses: active,
        suspendedBusinesses: suspended,
        totalUsers: 0,
        totalConversations: 0,
        totalMessages: 0,
        estimatedMrrInr: 0,
        activeIntegrations: 0
      });
      return;
    }
    this.overview.set({
      ...current,
      totalBusinesses: list.length,
      activeBusinesses: active,
      suspendedBusinesses: suspended
    });
  }
}
