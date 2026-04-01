import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { LanguageService, Language } from '../core/services/language.service';

@Component({
  standalone: true,
  selector: 'app-register',
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
  imports: [CommonModule, FormsModule, RouterModule]
})
export class RegisterComponent {
  currentLang: any;
  currentYear = new Date().getFullYear();

  // Form State
  form = {
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    role: 'FARMER'
  };

  // Validation Errors
  errors: any = {
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: ''
  };

  // Touch States
  touched: any = {
    name: false,
    email: false,
    phone: false,
    password: false,
    confirmPassword: false
  };

  // UI States
  loading = false;
  checkingEmail = false;
  checkingPhone = false;
  showPassword = false;
  showConfirmPassword = false;
  agreeTerms = false;
  successMessage = '';
  generalError = '';

  private emailTimer: any;

  constructor(
    private router: Router,
    private authService: AuthService,
    private langService: LanguageService
  ) {
    this.currentLang = this.langService.currentLanguage;
  }

  setLanguage(lang: Language) {
    this.langService.setLanguage(lang);
  }

  t(key: string): string {
    return this.langService.translate(key);
  }

  // ==================== ROLE SELECTION ====================
  setRole(role: string) {
    this.form.role = role;
  }

  onlyNumbers(event: any) {
    const charCode = (event.which) ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault();
      return false;
    }
    return true;
  }

  // ==================== VALIDATION METHODS ====================

  validateName() {
    this.touched.name = true;
    const name = this.form.name.trim();

    if (!name) {
      this.errors.name = 'Full name is required';
    } else if (name.length < 3) {
      this.errors.name = 'Name must be at least 3 characters';
    } else if (name.length > 50) {
      this.errors.name = 'Name cannot exceed 50 characters';
    } else if (!/^[a-zA-Z\s]+$/.test(name)) {
      this.errors.name = 'Name can only contain letters and spaces';
    } else {
      this.errors.name = '';
    }
  }

  validateEmail() {
    const email = this.form.email.trim();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!email) {
      this.errors.email = 'Email address is required';
      return;
    }

    if (!emailRegex.test(email)) {
      this.errors.email = 'Please enter a valid email address';
      return;
    }

    // Block disposable email domains
    const blockedDomains = [
      'tempmail.com', '10minutemail.com', 'mailinator.com',
      'guerrillamail.com', 'throwaway.email', 'fakeinbox.com'
    ];

    const domain = email.split('@')[1]?.toLowerCase();
    if (blockedDomains.includes(domain)) {
      this.errors.email = 'Disposable email addresses are not allowed';
      return;
    }

    this.errors.email = '';
  }

  onEmailChange() {
    this.validateEmail();

    if (this.emailTimer) {
      clearTimeout(this.emailTimer);
    }

    if (!this.errors.email && this.form.email) {
      this.emailTimer = setTimeout(() => {
        this.checkEmailExists();
      }, 800);
    }
  }

  onEmailBlur() {
    this.touched.email = true;
    this.validateEmail();
    if (!this.errors.email && this.form.email) {
      this.checkEmailExists();
    }
  }

  async checkEmailExists() {
    if (this.errors.email || !this.form.email) return;

    this.checkingEmail = true;
    try {
      const exists = await this.authService.checkEmail(this.form.email);
      if (exists) {
        this.errors.email = 'Email has already been registered';
        this.generalError = 'This email address has already been registered. Please use another or sign in.';
      } else {
        // Clear the general error if it was specifically about email being taken
        if (this.generalError && (this.generalError.includes('already registered') || this.generalError.includes('already exists'))) {
          this.generalError = '';
        }
      }
    } catch (err) {
      console.error('Email check failed', err);
    } finally {
      this.checkingEmail = false;
    }
  }

  validatePhone() {
    const phone = this.form.phone.replace(/\D/g, ''); // Remove non-digits
    this.form.phone = phone; // Update form with clean number

    if (!phone) {
      this.errors.phone = 'Mobile number is required';
    } else if (!/^[6-9]\d{9}$/.test(phone)) {
      this.errors.phone = 'Enter a valid 10-digit Indian mobile number';
    } else {
      this.errors.phone = '';
      // If valid format, check if exists
      if (phone.length === 10) {
        this.checkPhoneExists();
      }
    }
  }

  async checkPhoneExists() {
    if (this.errors.phone || !this.form.phone || this.form.phone.length !== 10) return;

    this.checkingPhone = true;
    try {
      const exists = await this.authService.checkPhone(this.form.phone);
      if (exists) {
        this.errors.phone = 'Mobile number has already been registered';
        this.generalError = 'This mobile number has already been registered. Please use another or sign in.';
      } else {
        if (this.generalError && this.generalError.includes('mobile number')) {
          this.generalError = '';
        }
      }
    } catch (err) {
      console.error('Phone check failed', err);
    } finally {
      this.checkingPhone = false;
    }
  }

  validatePassword() {
    const p = this.form.password;

    if (!p) {
      this.errors.password = 'Password is required';
    } else if (p.length < 8) {
      this.errors.password = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(p)) {
      this.errors.password = 'Must include an uppercase letter';
    } else if (!/[a-z]/.test(p)) {
      this.errors.password = 'Must include a lowercase letter';
    } else if (!/[0-9]/.test(p)) {
      this.errors.password = 'Must include a number';
    } else if (!/[!@#$%^&*(),.?:{}|<>]/.test(p)) {
      this.errors.password = 'Must include a special character';
    } else {
      this.errors.password = '';
    }

    // Also validate confirm password when password changes
    if (this.form.confirmPassword) {
      this.validateConfirmPassword();
    }
  }

  validateConfirmPassword() {
    if (!this.form.confirmPassword) {
      this.errors.confirmPassword = 'Please confirm your password';
    } else if (this.form.confirmPassword !== this.form.password) {
      this.errors.confirmPassword = 'Passwords do not match';
    } else {
      this.errors.confirmPassword = '';
    }
  }

  // ==================== PASSWORD STRENGTH ====================

  hasUppercase(): boolean {
    return /[A-Z]/.test(this.form.password);
  }

  hasLowercase(): boolean {
    return /[a-z]/.test(this.form.password);
  }

  hasNumber(): boolean {
    return /[0-9]/.test(this.form.password);
  }

  hasSpecial(): boolean {
    return /[!@#$%^&*(),.?:{}|<>]/.test(this.form.password);
  }

  getPasswordStrength(): number {
    let strength = 0;
    const p = this.form.password;

    if (p.length >= 8) strength++;
    if (this.hasUppercase()) strength++;
    if (this.hasLowercase()) strength++;
    if (this.hasNumber()) strength++;
    if (this.hasSpecial()) strength++;

    return strength;
  }

  getPasswordStrengthText(): string {
    const strength = this.getPasswordStrength();
    if (strength === 0) return 'Very Weak';
    if (strength === 1) return 'Weak';
    if (strength === 2) return 'Fair';
    if (strength === 3) return 'Good';
    if (strength === 4) return 'Strong';
    return 'Very Strong';
  }

  // ==================== FORM HELPERS ====================

  isFormValid(): boolean {
    // Check all fields are filled
    const allFieldsFilled =
      this.form.name.trim() !== '' &&
      this.form.email.trim() !== '' &&
      this.form.phone.trim() !== '' &&
      this.form.password !== '' &&
      this.form.confirmPassword !== '';

    // Check no validation errors
    const noErrors = Object.values(this.errors).every(e => !e);

    // Check not currently checking email
    const notChecking = !this.checkingEmail;

    return allFieldsFilled && noErrors && notChecking;
  }

  getButtonText(): string {
    if (this.loading) {
      return 'Creating Account...';
    }
    if (!this.agreeTerms) {
      return 'Accept Terms to Continue';
    }
    if (!this.isFormValid()) {
      return 'Complete All Fields';
    }
    return 'Create Account';
  }

  validateAllFields() {
    this.touched = {
      name: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true
    };

    this.validateName();
    this.validateEmail();
    this.validatePhone();
    this.validatePassword();
    this.validateConfirmPassword();
  }

  // ==================== SUBMIT ====================

  async handleSubmit() {
    this.generalError = '';
    this.successMessage = '';

    // Validate all fields
    this.validateAllFields();

    if (!this.isFormValid()) {
      this.generalError = 'Please fix all validation errors before submitting.';
      return;
    }

    if (!this.agreeTerms) {
      this.generalError = 'Please accept the Terms of Service and Privacy Policy.';
      return;
    }

    this.loading = true;

    try {
      // 1. Register the user
      await this.authService.register({
        name: this.form.name.trim(),
        email: this.form.email.trim().toLowerCase(),
        phone: this.form.phone,
        password: this.form.password,
        role: this.form.role
      });

      // 2. Show success message
      this.successMessage = 'Account created successfully! Signing you in...';

      // 3. Auto-login after successful registration
      const user = await this.authService.login(this.form.email, this.form.password);

      // 4. Navigate based on role after short delay
      setTimeout(() => {
        const role = user.role?.toUpperCase();
        const routes: { [key: string]: string } = {
          'BUYER': '/consumer/dashboard',
          'CONSUMER': '/consumer/dashboard',
          'FARMER': '/farmer/dashboard',
          'DISTRIBUTOR': '/distributor/dashboard',
          'ADMIN': '/admin/dashboard'
        };

        const targetRoute = routes[role] || '/';
        this.router.navigate([targetRoute]);
      }, 1500);

    } catch (err: any) {
      console.error('Registration failed:', err);
      this.handleRegistrationError(err);
    } finally {
      this.loading = false;
    }
  }

  private handleRegistrationError(err: any) {
    const status = err.status;
    const backendMsg: string = (
      err?.error?.message ||
      err?.error?.error ||
      err?.message ||
      ''
    ).toLowerCase();

    if (status === 0) {
      this.generalError = 'Cannot connect to server. Please check your internet connection.';
    } else if (status === 400) {
      if (backendMsg.includes('already') || backendMsg.includes('exists') || backendMsg.includes('registered')) {
        this.generalError = 'This email address has already been registered. Please sign in instead.';
        this.errors.email = 'Email has already been registered';
      } else if (backendMsg.includes('email')) {
        this.generalError = 'There was an issue with your email. Please try a different one.';
      } else if (backendMsg.includes('password')) {
        this.generalError = 'Password issue. Please ensure it meets all requirements.';
      } else if (backendMsg.includes('phone')) {
        this.generalError = 'Invalid phone number. Please enter a valid 10-digit mobile number.';
      } else {
        this.generalError = err?.error?.message || 'Invalid registration details. Please check all fields.';
      }
    } else if (status === 429) {
      this.generalError = 'Too many attempts. Please try again later.';
    } else if (status >= 500) {
      this.generalError = 'Server error. Please try again later.';
    } else {
      this.generalError = err?.error?.message || err?.message || 'Registration failed. Please try again.';
    }
  }
}