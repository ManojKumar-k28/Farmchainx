import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { LanguageService, Language } from '../core/services/language.service';
import { ParticlesComponent } from '../shared/components/particles/particles.component';

@Component({
    selector: 'app-forgot-password',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './forgot-password.component.html',
    styleUrls: ['./login.component.css']
})
export class ForgotPasswordComponent {
    private fb = inject(FormBuilder);
    private auth = inject(AuthService);
    private langService = inject(LanguageService);

    forgotForm = this.fb.group({
        email: ['', [Validators.required, Validators.email]]
    });
    message = '';
    error = '';
    loading = false;
    currentLang = this.langService.currentLanguage;

    setLanguage(lang: Language) {
        this.langService.setLanguage(lang);
    }

    t(key: string): string {
        return this.langService.translate(key);
    }

    async onSubmit() {
        if (this.forgotForm.invalid) return;
        this.loading = true;
        this.message = '';
        this.error = '';

        try {
            await this.auth.forgotPassword(this.forgotForm.value.email!);
            this.message = 'reset_link_sent';
        } catch (err: any) {
            this.error = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        } finally {
            this.loading = false;
        }
    }
}
