import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { LanguageService, Language } from '../core/services/language.service';
import { ParticlesComponent } from '../shared/components/particles/particles.component';

@Component({
    selector: 'app-reset-password',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterModule],
    templateUrl: './reset-password.component.html',
    styleUrls: ['./login.component.css']
})
export class ResetPasswordComponent implements OnInit {
    private fb = inject(FormBuilder);
    private auth = inject(AuthService);
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private langService = inject(LanguageService);

    token = '';
    message = '';
    error = '';
    loading = false;
    currentLang = this.langService.currentLanguage;

    resetForm = this.fb.group({
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required]
    }, { validators: this.passwordMatchValidator });

    setLanguage(lang: Language) {
        this.langService.setLanguage(lang);
    }

    t(key: string): string {
        return this.langService.translate(key);
    }

    ngOnInit() {
        this.token = this.route.snapshot.queryParamMap.get('token') || '';
        if (!this.token) {
            this.error = 'Invalid or missing reset token.';
        }
    }

    passwordMatchValidator(g: AbstractControl) {
        const pass = g.get('password')?.value;
        const confirm = g.get('confirmPassword')?.value;
        return pass === confirm ? null : { 'mismatch': true };
    }

    async onSubmit() {
        if (this.resetForm.invalid || !this.token) return;
        this.loading = true;
        this.error = '';

        try {
            await this.auth.resetPassword(this.token, this.resetForm.value.password!);
            this.message = this.t('reset_success') || 'Password has been reset successfully. Redirecting to login...';
            setTimeout(() => this.router.navigate(['/login']), 3000);
        } catch (err: any) {
            this.error = err?.error?.message || err?.message || 'An error occurred. Please try again.';
        } finally {
            this.loading = false;
        }
    }
}
