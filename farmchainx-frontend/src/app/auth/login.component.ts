import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { LanguageService, Language } from '../core/services/language.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  isOtpMode = false;
  otpSent = false;
  showPassword = false;
  rememberMe = false;
  error = '';
  successMessage = '';
  loading = false;
  showNoAccountWarning = false;
  currentLang: any;
  currentYear = new Date().getFullYear();

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private langService: LanguageService,
    private cdr: ChangeDetectorRef
  ) {
    this.currentLang = this.langService.currentLanguage;
    this.loginForm = this.fb.group({
      identifier: ['', [Validators.required]],
      password: ['', []],
      otp: ['', []]
    });
    this.updateValidators();
  }

  updateValidators() {
    const passwordControl = this.loginForm.get('password');
    const otpControl = this.loginForm.get('otp');

    if (this.isOtpMode) {
      passwordControl?.clearValidators();
      otpControl?.setValidators([Validators.required, Validators.minLength(6), Validators.maxLength(6)]);
    } else {
      otpControl?.clearValidators();
      passwordControl?.setValidators([Validators.required, Validators.minLength(6)]);
    }
    passwordControl?.updateValueAndValidity();
    otpControl?.updateValueAndValidity();
  }

  toggleLoginMode() {
    this.isOtpMode = !this.isOtpMode;
    this.otpSent = false;
    this.clearMessages();
    this.updateValidators();
  }

  async sendOtp() {
    this.clearMessages();
    const identifier = this.loginForm.get('identifier')?.value;
    if (!identifier) {
      this.error = 'Please enter Email or Mobile Number';
      return;
    }

    this.loading = true;
    try {
      await this.auth.sendOtp(identifier);
      this.otpSent = true;
      this.successMessage = 'OTP sent successfully! Please check your email or mobile.';
    } catch (err: any) {
      this.error = err.message || 'Failed to send OTP';
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  ngOnInit(): void {
    // Check for registration success message
    this.route.queryParams.subscribe(params => {
      if (params['registered'] === 'true') {
        this.successMessage = 'Account created successfully! Please sign in.';
      }
      if (params['logout'] === 'true') {
        this.successMessage = 'You have been logged out successfully.';
      }
    });

    // Load remembered email
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      this.loginForm.patchValue({ email: rememberedEmail });
      this.rememberMe = true;
    }
  }

  setLanguage(lang: Language) {
    this.langService.setLanguage(lang);
  }

  t(key: string): string {
    return this.langService.translate(key);
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  getButtonText(): string {
    if (this.loading) {
      if (this.isOtpMode && !this.otpSent) return 'Sending OTP...';
      if (this.isOtpMode && this.otpSent) return 'Verifying...';
      return 'Signing In...';
    }
    if (this.isOtpMode && !this.otpSent) {
      const idCtrl = this.loginForm.get('identifier');
      if (idCtrl?.invalid && idCtrl?.touched) return 'Enter Details';
      return 'Send OTP';
    }
    if (this.isOtpMode && this.otpSent) {
      if (this.loginForm.invalid && this.loginForm.touched) return 'Enter OTP';
      return 'Verify & Login';
    }
    if (this.loginForm.invalid && this.loginForm.touched) {
      return 'Complete Form';
    }
    return 'Sign In';
  }

  getErrorTitle(): string {
    if (this.showNoAccountWarning) {
      return 'Account Not Found';
    }
    if (this.error.toLowerCase().includes('password') || this.error.toLowerCase().includes('credential') || this.error.toLowerCase().includes('invalid')) {
      return 'Invalid Credentials';
    }
    if (this.error.toLowerCase().includes('network')) {
      return 'Connection Error';
    }
    return 'Login Failed';
  }

  clearMessages() {
    this.error = '';
    this.successMessage = '';
    this.showNoAccountWarning = false;
  }

  navigateToRegister() {
    const email = this.loginForm.get('email')?.value;
    this.router.navigate(['/register'], {
      queryParams: email ? { email: email } : {}
    });
  }

  async onSubmit() {
    this.clearMessages();

    if (this.isOtpMode && !this.otpSent) {
      const idCtrl = this.loginForm.get('identifier');
      idCtrl?.markAsTouched();
      if (idCtrl?.invalid) {
        this.error = 'Please enter a valid Email or Mobile Number.';
        return;
      }
      await this.sendOtp();
      return;
    }

    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid) {
      this.error = 'Please fill in all required fields correctly.';
      return;
    }

    this.loading = true;
    const { identifier, password, otp } = this.loginForm.value;

    try {
      let user: any;
      if (this.isOtpMode) {
        user = await this.auth.verifyOtp(identifier, otp);
      } else {
        user = await this.auth.login(identifier, password);
      }

      if (!user) {
        this.showNoAccountWarning = true;
        this.error = 'No account found with this identifier.';
        this.loading = false;
        return;
      }

      // ... rest of success logic ...
      this.successMessage = `Welcome back, ${user.name || user.email.split('@')[0]}! Redirecting...`;
      this.onLoginSuccess(user);

    } catch (err: any) {
      this.handleLoginError(err);
    } finally {
      this.loading = false;
      this.cdr.detectChanges();
    }
  }

  private onLoginSuccess(user: any) {
    if (this.rememberMe) {
      localStorage.setItem('rememberedEmail', user.email);
    }
    setTimeout(() => {
      const role = user.role?.toUpperCase();
      const routes: any = {
        'FARMER': '/farmer/dashboard',
        'ADMIN': '/admin/dashboard',
        'DISTRIBUTOR': '/distributor/dashboard',
        'CONSUMER': '/consumer/dashboard',
        'BUYER': '/consumer/dashboard'
      };
      this.router.navigate([routes[role] || '/']);
    }, 1500);
  }

  private handleLoginError(err: any) {
    const status = err.status;
    // Backend returns error details in err.error.message (our ApiResponse wrapper)
    const backendMsg: string = (
      err?.error?.message ||
      err?.error?.error ||
      err?.message ||
      ''
    ).toLowerCase();

    if (status === 0) {
      this.error = 'Cannot connect to server. Please check your internet connection and try again.';
    } else if (status === 400) {
      // Business-logic errors (wrong credentials, user not found, etc.)
      if (backendMsg.includes('not found') || backendMsg.includes('no account')) {
        this.showNoAccountWarning = true;
        this.error = 'No account found with this identifier. Please register first.';
      } else if (backendMsg.includes('password') || backendMsg.includes('credential') || backendMsg.includes('invalid')) {
        this.error = 'Invalid login credentials. Please check your email/phone and password.';
      } else if (backendMsg.includes('otp') || backendMsg.includes('expired')) {
        this.error = 'OTP is invalid or expired. Please request a new one.';
      } else if (backendMsg.includes('blocked') || backendMsg.includes('disabled')) {
        this.error = 'This account has been disabled. Please contact support.';
      } else {
        this.error = err?.error?.message || 'Invalid request. Please check your details.';
      }
    } else if (status === 401) {
      this.error = 'Unauthorized. Please check your credentials and try again.';
    } else if (status === 403) {
      this.error = 'Access denied. Your account may not have permission for this action.';
    } else if (status === 429) {
      this.error = 'Too many attempts. Please wait a few minutes and try again.';
    } else if (status >= 500) {
      this.error = 'Server error. Please try again later or contact support.';
    } else {
      this.error = 'An unexpected error occurred. Please try again.';
    }
  }
}