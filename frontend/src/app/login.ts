import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { apiUrl } from './api-url';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './app.css',
})
export class LoginPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient)

  protected mode: 'login' | 'reset' = 'login';
  protected isPasswordVisible = false;
  protected isSubmitting = false;
  protected feedback = '';

  protected readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rememberMe: [false],
  });

  protected readonly resetForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    const rememberedEmail = localStorage.getItem('sistech-remembered-email');
    if (rememberedEmail) {
      this.loginForm.patchValue({ email: rememberedEmail, rememberMe: true });
    }
  }

  protected submitLogin(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.feedback = 'Confira seu e-mail e sua senha para continuar.';
      return;
    }
    if (this.isSubmitting) return;
    this.isSubmitting = true;

    if (this.loginForm.controls.rememberMe.value) {
      localStorage.setItem('sistech-remembered-email', this.loginForm.controls.email.value);
    } else {
      localStorage.removeItem('sistech-remembered-email');
    }

    this.feedback = '';

    this.http
      .post<{ access_token: string }>(apiUrl('/auth/login'), {
        email: this.loginForm.controls.email.value,
        senha: this.loginForm.controls.password.value,
      })
      .subscribe({
        next: (res) => {
          localStorage.setItem('sistech-token', res.access_token);
          const payload = JSON.parse(atob(res.access_token.split('.')[1]));
          const headers = { Authorization: `Bearer ${res.access_token}` };
          localStorage.setItem('sistech-email', payload.email);
          localStorage.removeItem('sistech-role');
          const userRequest = payload.sub
            ? this.http.get<any>(apiUrl(`/usuarios/${payload.sub}`), { headers })
            : this.http.get<any[]>(apiUrl('/usuarios'), { headers });
          userRequest.subscribe({
            next: (resultado) => {
              const usuario = Array.isArray(resultado)
                ? resultado.find((item) =>
                    String(item.email ?? '').toLocaleLowerCase() ===
                    String(payload.email ?? '').toLocaleLowerCase(),
                  )
                : resultado;
              const tipoUsuario = usuario?.tipo_usuario;
              if (!tipoUsuario) {
                this.isSubmitting = false;
                this.feedback = 'Não foi possível identificar o perfil do usuário.';
                return;
              }
              localStorage.setItem('sistech-role', tipoUsuario);
              if (tipoUsuario === 'Cliente') {
                void this.router.navigateByUrl('/portal');
              } else if (tipoUsuario === 'Funcionario') {
                void this.router.navigateByUrl('/technician');
              } else {
                void this.router.navigateByUrl('/dashboard');
              }
            },
            error: () => {
              this.isSubmitting = false;
              this.feedback = 'Não foi possível identificar o perfil do usuário.';
            },
          });
        },
        error: () => {
          this.isSubmitting = false;
          this.feedback = 'E-mail ou senha inválidos.';
        },
      });
  }

  protected openResetForm(): void {
    this.resetForm.controls.email.setValue(this.loginForm.controls.email.value);
    this.resetForm.markAsUntouched();
    this.feedback = '';
    this.mode = 'reset';
  }

  protected submitReset(): void {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.feedback = 'Solicite a redefinição de senha ao administrador do sistema.';
  }

  protected togglePasswordVisibility(): void {
    this.isPasswordVisible = !this.isPasswordVisible;
  }
}
