import { Component, inject, OnInit, signal } from '@angular/core';
import { FormField, FormRoot, form, minLength, required } from '@angular/forms/signals';
import { Router } from '@angular/router';

import { IdentityAuthService } from '../../../../core/auth/identity-auth.service';
import { AuthLayoutComponent } from '../../../../layouts/auth-layout/auth-layout.component';
import { UiAlertComponent, type AlertTone } from '../../../../shared/ui/alert/ui-alert.component';
import { UiButtonComponent } from '../../../../shared/ui/button/ui-button.component';
import { UiFieldComponent } from '../../../../shared/ui/field/ui-field.component';

@Component({
  selector: 'app-identity-change-password',
  imports: [FormField, FormRoot, UiAlertComponent, UiButtonComponent, UiFieldComponent, AuthLayoutComponent],
  templateUrl: './change-password.component.html',
})
export class IdentityChangePasswordComponent implements OnInit {
  private readonly auth = inject(IdentityAuthService);
  private readonly router = inject(Router);
  protected readonly values = signal({ password: '', confirmation: '' });
  protected readonly passwordForm = form(this.values, (path) => {
    required(path.password, { message: 'Ingresa la nueva contraseña.' });
    minLength(path.password, 8, { message: 'La contraseña debe tener al menos 8 caracteres.' });
    required(path.confirmation, { message: 'Confirma la nueva contraseña.' });
  });
  protected readonly notice = signal<{ text: string; tone: AlertTone } | null>(null);
  protected readonly submitting = signal(false);

  async ngOnInit(): Promise<void> {
    if (!this.auth.user()) {
      try { await this.auth.restore(); } catch { /* la sesión no se pudo recuperar */ }
    }
    if (!this.auth.user()) {
      await this.router.navigateByUrl('/login');
      return;
    }
    if (!this.auth.user()?.mustChangePassword) await this.router.navigateByUrl('/');
  }

  protected async submit(): Promise<void> {
    this.passwordForm().markAsTouched();
    const { password, confirmation } = this.values();
    if (this.passwordForm().invalid() || password !== confirmation || /[<>]/.test(password) || password.length > 72) {
      this.notice.set({ text: password !== confirmation ? 'Las contraseñas no coinciden.' : 'La contraseña debe tener entre 8 y 72 caracteres.', tone: 'warning' });
      return;
    }
    this.notice.set(null);
    this.submitting.set(true);
    try {
      await this.auth.changePassword(password);
      await this.auth.logout();
      await this.router.navigate(['/login'], { queryParams: { password: 'changed' } });
    } catch {
      this.notice.set({ text: 'No se pudo cambiar la contraseña. Inténtalo nuevamente.', tone: 'error' });
    } finally {
      this.submitting.set(false);
    }
  }
}
