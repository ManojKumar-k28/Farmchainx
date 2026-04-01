import { Component, signal, inject, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { LanguageService, Language } from '../../../core/services/language.service';
import { LucideAngularModule } from 'lucide-angular';

interface Message {
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './ai-assistant.component.html',
  styleUrls: ['./ai-assistant.component.css']
})
export class AiAssistantComponent implements AfterViewChecked {
  private http = inject(HttpClient);
  public langService = inject(LanguageService);

  isOpen = signal(false);
  isListening = signal(false);
  isTyping = signal(false);
  messages = signal<Message[]>([
    { text: 'Hello! I am your FarmChainX Assistant. Ask me anything about crops, market prices, or farming techniques.', sender: 'ai', timestamp: new Date() }
  ]);
  inputMessage = '';

  @ViewChild('scrollMe') private myScrollContainer!: ElementRef;

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  scrollToBottom(): void {
    try {
      if (this.myScrollContainer) {
        this.myScrollContainer.nativeElement.scrollTop = this.myScrollContainer.nativeElement.scrollHeight;
      }
    } catch (err) {}
  }

  toggleChat() {
    this.isOpen.update(v => !v);
  }

  sendMessage() {
    if (!this.inputMessage.trim()) return;

    const userMsg: Message = {
      text: this.inputMessage,
      sender: 'user',
      timestamp: new Date()
    };

    this.messages.update(msgs => [...msgs, userMsg]);
    const query = this.inputMessage;
    this.inputMessage = '';
    this.processNLP(query);
  }

  processNLP(query: string) {
    this.isTyping.set(true);
    const lang = this.langService.currentLanguage();

    // Mapping NLP queries to backend AI endpoints
    let endpoint = '/ai/crop-info';
    let body: any = { cropName: query, location: 'India', language: lang };

    if (query.toLowerCase().includes('price') || query.toLowerCase().includes('market')) {
       endpoint = '/ai/consumer-crop-info';
    } else if (query.toLowerCase().includes('sow') || query.toLowerCase().includes('plant')) {
       endpoint = '/ai/sowing-suitability';
       body = { cropName: query.replace(/sow|plant|how to|about/gi, '').trim(), district: 'Unknown', state: 'India', language: lang };
    }

    this.http.post<any>(`${environment.apiUrl}${endpoint}`, body).subscribe({
      next: (res) => {
        let responseText = '';
        if (res.success && res.data) {
          const d = res.data;
          if (endpoint === '/ai/sowing-suitability') {
            responseText = d.analysis || `Suitability: ${d.suitability_score}%`;
          } else {
            responseText = d.HEALTH_BENEFITS || d.BEST_SEASON || d.MARKET_PRICE || JSON.stringify(d).substring(0, 200) + '...';
          }
        } else {
          responseText = "I'm sorry, I couldn't find specific information on that. Could you try rephrasing?";
        }

        const aiMsg: Message = {
          text: responseText,
          sender: 'ai',
          timestamp: new Date()
        };
        this.messages.update(msgs => [...msgs, aiMsg]);
        this.isTyping.set(false);
        this.speak(responseText);
      },
      error: () => {
        this.isTyping.set(false);
        const errorMsg: Message = { text: "Service temporarily unavailable. Try again later.", sender: 'ai', timestamp: new Date() };
        this.messages.update(msgs => [...msgs, errorMsg]);
      }
    });
  }

  // Voice Interaction
  startListening() {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = this.getLangCode();
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    this.isListening.set(true);
    recognition.start();

    recognition.onresult = (event: any) => {
      if (event.results && event.results[0] && event.results[0][0]) {
        const transcript = event.results[0][0].transcript;
        this.inputMessage = transcript;
        this.isListening.set(false);
        this.sendMessage();
      }
    };

    recognition.onerror = () => this.isListening.set(false);
    recognition.onend = () => this.isListening.set(false);
  }

  speak(text: string) {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = this.getLangCode();
    window.speechSynthesis.speak(utterance);
  }

  private getLangCode(): string {
     const langMap: any = { 'en': 'en-US', 'hi': 'hi-IN', 'ta': 'ta-IN', 'te': 'te-IN', 'kn': 'kn-IN' };
     return langMap[this.langService.currentLanguage()] || 'en-US';
  }

  t(key: string): string {
    return this.langService.translate(key);
  }
}
