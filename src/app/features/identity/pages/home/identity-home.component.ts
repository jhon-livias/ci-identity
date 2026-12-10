import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IdentityAuthService } from '../../../../core/auth/identity-auth.service';
import { UiButtonComponent } from '../../../../shared/ui/button/ui-button.component';

@Component({
  selector: 'app-identity-home',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, UiButtonComponent],
  templateUrl: './identity-home.component.html',
})
export class IdentityHomeComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly auth = inject(IdentityAuthService);
  readonly sessionEnding = this.auth.sessionEnding;
  readonly renewing = signal(false);
  readonly menuOpen = signal(false);
  readonly profileOpen = signal(false);
  readonly notificationsOpen = signal(false);
  readonly displayName = computed(() => this.auth.user()?.displayName || this.auth.user()?.username || 'Usuario');

  async ngOnInit(): Promise<void> {
    try {
      if (!await this.auth.restore()) {
        await this.router.navigateByUrl('/login');
        return;
      }
      if (this.auth.user()?.mustChangePassword) await this.router.navigateByUrl('/cambiar-contrasena');
    } catch {
      await this.router.navigateByUrl('/login');
    }
  }

  toggleMenu(): void { this.menuOpen.update((value) => !value); }
  toggleProfile(event: MouseEvent): void {
    event.stopPropagation();
    this.notificationsOpen.set(false);
    this.profileOpen.update((value) => !value);
  }
  toggleNotifications(event: MouseEvent): void {
    event.stopPropagation();
    this.profileOpen.set(false);
    this.notificationsOpen.update((value) => !value);
  }
  closePanels(): void { this.profileOpen.set(false); this.notificationsOpen.set(false); }
  openSecurity(): void {
    this.profileOpen.set(false);
    void this.router.navigateByUrl('/seguridad');
  }

  async continueSession(): Promise<void> {
    if (this.renewing()) return;
    this.renewing.set(true);
    const ok = await this.auth.renew();
    this.renewing.set(false);
    if (!ok) await this.logout();
  }

  async logout(): Promise<void> {
    try {
      await this.auth.logout();
    } finally {
      await this.router.navigateByUrl('/login');
    }
  }
}
