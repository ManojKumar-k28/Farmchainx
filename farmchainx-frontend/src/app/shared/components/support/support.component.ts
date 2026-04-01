import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SupportService, Ticket, TicketMessage } from '../../../core/services/support.service';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-support',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="support-container animate-fade-in">
      
      <!-- ── TOP NAVIGATION (VIEW CONTROLS) ── -->
      <div class="view-orchestrator glass-card mb-8">
        <div class="view-branding">
          <span class="pulse-emerald">🛡️</span>
          <div>
            <h3>Support Terminal</h3>
            <p>Node Communication & Logistics</p>
          </div>
        </div>
        <div class="view-tabs">
          <button 
            class="view-tab" 
            [class.active]="activeView === 'list'"
            (click)="activeView = 'list'; selectedTicket = null">
            <span class="icon">📁</span> My Active Tickets
          </button>
          <button 
            class="view-tab highlight" 
            [class.active]="activeView === 'new'"
            (click)="activeView = 'new'; selectedTicket = null">
            <span class="icon">➕</span> Rise New Protocol
          </button>
        </div>
      </div>

      <div class="support-viewport">
        
        <!-- ── VIEW 1: PREMIUM TICKET GRID ── -->
        <div *ngIf="activeView === 'list' && !selectedTicket" class="tickets-grid-view animate-slide-up">
           <div class="grid-header">
              <h2>My Support Ledger</h2>
              <div class="search-bar">
                 <input type="text" placeholder="Search ticket ID or subject..." class="glass-input">
              </div>
           </div>

           <div *ngIf="loading" class="loading-grid">
              <div *ngFor="let i of [1,2,3]" class="skeleton-card"></div>
           </div>

           <div *ngIf="!loading && tickets.length === 0" class="empty-ledger">
              <div class="icon-blob">📭</div>
              <h3>Ledger is Empty</h3>
              <p>No active synchronization requests found in your history.</p>
              <button class="btn-primary mt-6" (click)="activeView = 'new'">Rise Initial Ticket</button>
           </div>

           <div *ngIf="!loading && tickets.length > 0" class="ticket-grid">
              <div *ngFor="let t of tickets" class="ticket-card premium-card" (click)="selectTicket(t)">
                <div class="card-glow"></div>
                <div class="card-meta">
                  <span class="id">#{{ t.ticketId }}</span>
                  <span class="status-pill" [attr.data-status]="t.status">{{ t.status }}</span>
                </div>
                <h3 class="subject">{{ t.subject }}</h3>
                <p class="desc">{{ t.description | slice:0:100 }}{{ t.description.length > 100 ? '...' : '' }}</p>
                <div class="card-footer">
                  <div class="info">
                    <span class="priority" [attr.data-prio]="t.priority">{{ t.priority }}</span>
                    <span class="date">📅 {{ t.createdAt | date:'MMM d, y' }}</span>
                  </div>
                  <div class="action">View History ➜</div>
                </div>
              </div>
           </div>
        </div>

        <!-- ── VIEW 2: NEW TICKET FORM (Modified from previous) ── -->
        <div *ngIf="activeView === 'new'" class="new-ticket-container animate-slide-up">
           <div class="new-ticket-form">
              <div class="form-header">
                <h3>🛡️ Rise Support Protocol</h3>
                <p>Initialize a secure communication channel with FCX Support Node.</p>
              </div>
              
              <div class="form-grid">
                <div class="form-group full">
                  <label>Node Identity (Email)</label>
                  <div class="input-wrapper disabled">
                    <span class="icon">📧</span>
                    <input type="text" [value]="currentUser.email" disabled class="bg-gray-50 cursor-not-allowed">
                  </div>
                </div>

                <div class="form-group">
                  <label>Issue Classification</label>
                  <div class="input-wrapper">
                    <span class="icon">🏷️</span>
                    <select [(ngModel)]="newTicket.issueType">
                      <option value="TECHNICAL">Technical Protocol</option>
                      <option value="PAYMENT">Transaction/Wallet</option>
                      <option value="ORDER">Procurement Dispute</option>
                      <option value="ACCOUNT">Identity Verification</option>
                      <option value="OTHER">Other Inquiry</option>
                    </select>
                  </div>
                </div>

                <div class="form-group">
                  <label>Priority Level</label>
                  <div class="input-wrapper">
                    <span class="icon">⚡</span>
                    <select [(ngModel)]="newTicket.priority">
                      <option value="LOW">Routine (Low)</option>
                      <option value="MEDIUM">Standard (Medium)</option>
                      <option value="HIGH">Escalated (High)</option>
                      <option value="CRITICAL">Critical Protocol</option>
                    </select>
                  </div>
                </div>

                <div class="form-group full">
                  <label>Protocol Subject</label>
                  <div class="input-wrapper">
                    <span class="icon">📝</span>
                    <input type="text" [(ngModel)]="newTicket.subject" placeholder="Summary of issue...">
                  </div>
                </div>

                <div class="form-group full">
                  <label>Detailed Transmission</label>
                  <div class="textarea-wrapper">
                    <textarea [(ngModel)]="newTicket.description" rows="6" placeholder="Provide complete logs or situation details..."></textarea>
                  </div>
                </div>
              </div>

              <div class="form-actions-bar">
                <button class="btn-cancel" (click)="activeView = 'list'">Abort Request</button>
                <button class="btn-submit" (click)="submitTicket()" [disabled]="submitting">
                  {{ submitting ? 'Transmitting...' : 'Identify & Send Ticket' }}
                </button>
              </div>
            </div>
        </div>

        <!-- ── VIEW 3: CONVERSATION VIEW ── -->
        <div *ngIf="selectedTicket && activeView === 'list'" class="conversation-container animate-fade-in">
           <div class="conversation-header mb-6">
              <button class="btn-back" (click)="selectedTicket = null">
                 🔙 Back to Ledger
              </button>
              <div class="header-details ml-6">
                 <h3>{{ selectedTicket.subject }}</h3>
                 <div class="meta">
                   <span class="id">#{{ selectedTicket.ticketId }}</span> | 
                   <span class="prio">{{ selectedTicket.priority }}</span> | 
                   <span class="status">{{ selectedTicket.status }}</span>
                 </div>
              </div>
           </div>

           <div class="chat-viewport glass-card">
              <div class="messages-scroll" #scrollContainer>
                <div *ngFor="let m of selectedTicket.messages" class="message-wrapper" [class.ai]="m.isAdminResponse">
                  <div class="message-bubble" [class.admin-msg]="m.isAdminResponse">
                    <div class="msg-meta">
                      <strong>{{ m.isAdminResponse ? 'SYSTEM ADMIN' : 'MY NODE' }}</strong>
                      <span>{{ m.createdAt | date:'shortTime' }}</span>
                    </div>
                    <div class="msg-text">{{ m.message }}</div>
                  </div>
                </div>
                <div *ngIf="!selectedTicket.messages?.length" class="empty-chat">
                   📡 Transmission established. Secure channel is silent...
                </div>
              </div>

              <div class="chat-input-bar" *ngIf="selectedTicket.status !== 'RESOLVED' && selectedTicket.status !== 'CLOSED'">
                <input type="text" [(ngModel)]="replyText" placeholder="Type transmission..." (keyup.enter)="sendReply()">
                <button (click)="sendReply()" class="btn-send">Send ➜</button>
              </div>
           </div>
        </div>

      </div>
    </div>

  `,
  styles: [`
    /* Premium Top Orchestrator */
    .view-orchestrator {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 40px;
      backdrop-filter: blur(20px);
      background: white;
      border: 1px solid #f1f5f9;
      box-shadow: 0 10px 30px -5px rgba(0,0,0,0.03);
      border-radius: 20px;
    }
    .view-branding { display: flex; align-items: center; gap: 15px; }
    .view-branding h3 { margin: 0; font-size: 1.25rem; font-weight: 900; color: #0f172a; }
    .view-branding p { margin: 0; font-size: 0.75rem; color: #64748b; font-weight: 600; text-transform: uppercase; letter-spacing: 0.1em; }
    
    .view-tabs { display: flex; gap: 15px; }
    .view-tab {
      padding: 12px 24px;
      border-radius: 12px;
      font-weight: 700;
      font-size: 0.85rem;
      border: 1px solid transparent;
      transition: all 0.3s;
      display: flex;
      align-items: center;
      gap: 10px;
      color: #64748b;
      cursor: pointer;
    }
    .view-tab:hover { background: #f8fafc; color: #0f172a; }
    .view-tab.active { background: #0f172a; color: white; box-shadow: 0 10px 20px -5px rgba(15, 23, 42, 0.4); }
    .view-tab.highlight { border-color: rgba(16, 185, 129, 0.1); }
    .view-tab.highlight:hover { background: #f0fdf4; border-color: #10b981; color: #10b981; }
    .view-tab.highlight.active { background: #10b981; border-color: #10b981; color: white; }

    /* Grid View Style */
    .tickets-grid-view { max-width: 1200px; margin: 0 auto; }
    .grid-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px; }
    .grid-header h2 { font-size: 1.5rem; font-weight: 900; color: #0f172a; }
    .search-bar .glass-input {
      background: white;
      border: 1px solid #e2e8f0;
      padding: 10px 20px;
      border-radius: 12px;
      width: 300px;
      font-weight: 500;
    }

    .ticket-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
      gap: 24px;
    }
    .ticket-card {
      background: white;
      border: 1px solid #f1f5f9;
      border-radius: 20px;
      padding: 24px;
      cursor: pointer;
      position: relative;
      overflow: hidden;
      transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .ticket-card:hover { transform: translateY(-8px) scale(1.02); border-color: #10b981; box-shadow: 0 25px 50px -12px rgba(16, 185, 129, 0.1); }
    
    .card-meta { display: flex; justify-content: space-between; margin-bottom: 15px; }
    .card-meta .id { font-family: monospace; font-weight: 800; color: #94a3b8; }
    .status-pill {
      padding: 4px 12px;
      border-radius: 50px;
      font-size: 0.65rem;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .status-pill[data-status="OPEN"] { background: #f0fdf4; color: #166534; }
    .status-pill[data-status="IN_PROGRESS"] { background: #fffbeb; color: #92400e; }
    .status-pill[data-status="RESOLVED"] { background: #f0f9ff; color: #075985; }

    .ticket-card .subject { font-size: 1.15rem; font-weight: 800; color: #0f172a; margin: 0 0 10px; }
    .ticket-card .desc { font-size: 0.85rem; color: #64748b; margin-bottom: 20px; line-height: 1.6; font-weight: 500; }

    .card-footer { display: flex; justify-content: space-between; align-items: center; padding-top: 15px; border-top: 1px solid #f1f5f9; }
    .card-footer .date { font-size: 0.75rem; font-weight: 700; color: #94a3b8; }
    .card-footer .priority { font-size: 0.75rem; font-weight: 800; text-transform: uppercase; }
    .card-footer .priority[data-prio="HIGH"], .card-footer .priority[data-prio="CRITICAL"] { color: #ef4444; }
    .card-footer .action { font-size: 0.75rem; font-weight: 900; color: #10b981; }

    /* Conversation Design */
    .conversation-header { display: flex; align-items: center; padding: 0 10px; }
    .btn-back { background: white; border: 1px solid #e2e8f0; padding: 10px 20px; border-radius: 12px; font-weight: 700; font-size: 0.85rem; transition: all 0.3s; }
    .btn-back:hover { background: #f8fafc; color: #ef4444; border-color: #ef4444; }

    .chat-viewport { height: 600px; display: flex; flex-direction: column; overflow: hidden; background: white; border: 1px solid #f1f5f9; }
    .messages-scroll { flex: 1; padding: 30px; overflow-y: auto; display: flex; flex-direction: column; gap: 20px; }
    .chat-input-bar { padding: 20px 30px; border-top: 1px solid #f1f5f9; background: #f8fafc; display: flex; gap: 15px; }
    .chat-input-bar input { flex: 1; border: 1px solid #e2e8f0; padding: 14px 20px; border-radius: 14px; font-weight: 500; outline: none; }
    .chat-input-bar input:focus { border-color: #10b981; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.1); background: white; }
    .btn-send { background: #10b981; color: white; border: none; padding: 0 25px; border-radius: 14px; font-weight: 800; text-transform: uppercase; font-size: 0.8rem; }

    .empty-ledger { padding: 100px 0; text-align: center; }
    .empty-ledger .icon-blob { font-size: 4rem; opacity: 0.3; margin-bottom: 20px; }

    /* Existing Support Styles (Cleanup) */
    .support-container { height: 100%; display: flex; flex-direction: column; padding: 30px; overflow: hidden; }
    .support-viewport { flex: 1; overflow-y: auto; padding-bottom: 50px; }

    .loading-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 24px; }
    .skeleton-card { height: 250px; background: #f1f5f9; border-radius: 20px; animation: pulse 2s infinite; }
    @keyframes pulse { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }

    .message-bubble {
      max-width: 80%;
      padding: 16px 20px;
      border-radius: 20px;
      background: white;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
      align-self: flex-start;
      color: #334155;
      font-weight: 500;
      border: 1px solid #f1f5f9;
    }
    .message-wrapper.ai .message-bubble {
      align-self: flex-end;
      background: #f0fdf4;
      border: 1px solid #dcfce7;
      color: #166534;
    }
    .msg-meta { display: flex; justify-content: space-between; gap: 20px; margin-bottom: 8px; font-size: 0.75rem; }
    .msg-meta strong { color: #059669; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }
    .msg-meta span { color: #94a3b8; font-weight: 600; }
    
    .new-ticket-form { 
      padding: 50px; 
      max-width: 800px; 
      margin: 0 auto; 
      background: white;
      border-radius: 24px;
      box-shadow: 0 20px 40px -10px rgba(0,0,0,0.05);
    }
    .form-header { margin-bottom: 40px; border-bottom: 1px solid #f1f5f9; padding-bottom: 20px; }
    .form-header h3 { font-size: 1.75rem; font-weight: 900; color: #0f172a; margin: 0; }
    .form-header p { color: #64748b; font-weight: 500; margin-top: 8px; font-size: 0.95rem; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .form-group.full { grid-column: span 2; }
    .form-group label { display: block; margin-bottom: 10px; color: #334155; font-weight: 700; font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; }
    
    .input-wrapper { position: relative; display: flex; align-items: center; }
    .input-wrapper .icon { position: absolute; left: 16px; color: #94a3b8; font-size: 1.2rem; }
    .input-wrapper input, .input-wrapper select {
      width: 100%;
      padding: 14px 16px 14px 48px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      color: #0f172a;
      font-weight: 600;
      transition: all 0.3s;
    }
    .input-wrapper input:focus, .input-wrapper select:focus { border-color: #10b981; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.1); background: white; outline: none; }
    
    .textarea-wrapper textarea {
      width: 100%;
      padding: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      color: #0f172a;
      font-weight: 500;
      min-height: 150px;
      resize: vertical;
      transition: all 0.3s;
    }
    .textarea-wrapper textarea:focus { border-color: #10b981; box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.1); background: white; outline: none; }

    .form-actions-bar { display: flex; gap: 20px; justify-content: flex-end; margin-top: 40px; padding-top: 30px; border-top: 1px solid #f1f5f9; }
    .btn-submit { 
      background: #0f172a; 
      color: white; 
      border: none; 
      padding: 16px 32px; 
      border-radius: 14px; 
      font-weight: 800; 
      text-transform: uppercase; 
      letter-spacing: 0.05em; 
      font-size: 0.85rem;
      box-shadow: 0 10px 20px -5px rgba(15, 23, 42, 0.4);
      transition: all 0.3s;
      cursor: pointer;
    }
    .btn-submit:hover { transform: translateY(-3px); box-shadow: 0 15px 30px -5px rgba(15, 23, 42, 0.5); background: #10b981; }
    .btn-cancel { background: transparent; color: #64748b; font-weight: 700; font-size: 0.85rem; text-transform: uppercase; border: none; padding: 16px 24px; cursor: pointer; }
    .btn-cancel:hover { color: #ef4444; }

  `]
})
export class SupportComponent implements OnInit {
  private support = inject(SupportService);

  activeView: 'list' | 'new' = 'list';
  tickets: Ticket[] = [];
  selectedTicket: Ticket | null = null;
  loading = false;
  submitting = false;
  showNewTicket = false; // Kept for compatibility if used elsewhere, but activeView is prioritized

  newTicket = {
    subject: '',
    description: '',
    issueType: 'TECHNICAL',
    priority: 'MEDIUM'
  };

  replyText = '';

  get currentUser() {
    return JSON.parse(localStorage.getItem('user') || '{}');
  }

  ngOnInit() {
    this.loadTickets();
  }

  loadTickets() {
    const userId = this.currentUser.id;
    if (!userId) return;

    this.loading = true;
    this.support.getUserTickets(userId).subscribe({
      next: (res) => this.tickets = res,
      complete: () => this.loading = false
    });
  }

  selectTicket(t: Ticket) {
    this.selectedTicket = t;
    this.showNewTicket = false;
    this.support.getTicketMessages(t.id).subscribe(messages => {
      this.selectedTicket!.messages = messages;
    });
  }

  submitTicket() {
    if (!this.newTicket.subject || !this.newTicket.description) return;

    this.submitting = true;
    const payload = {
      ...this.newTicket,
      reportedById: this.currentUser.id,
      reportedByRole: this.currentUser.role || 'BUYER',
      status: 'OPEN'
    };

    this.support.createTicket(payload).subscribe({
      next: () => {
        this.submitting = false;
        this.showNewTicket = false;
        this.loadTickets();
        this.resetNewTicket();
      },
      error: () => this.submitting = false
    });
  }

  resetNewTicket() {
    this.newTicket = { subject: '', description: '', issueType: 'TECHNICAL', priority: 'MEDIUM' };
  }

  sendReply() {
    if (!this.replyText.trim() || !this.selectedTicket) return;

    const payload = {
      senderId: this.currentUser.id,
      senderRole: this.currentUser.role || 'BUYER',
      message: this.replyText,
      isAdminResponse: false,
      visibleTo: 'ADMIN' // Always visible to admin
    };

    this.support.addMessageToTicket(this.selectedTicket.id, payload).subscribe(() => {
      this.replyText = '';
      this.selectTicket(this.selectedTicket!);
    });
  }
}
