import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { apiUrl } from './api-url';

type Profile = 'client' | 'technician';

function passwordsMatch(control: AbstractControl): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmation = control.get('confirmPassword')?.value;
  return password === confirmation ? null : { passwordsMismatch: true };
}

@Component({
  selector: 'app-registration',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './app.css',
})
export class RegistrationPage {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);

  protected profile: Profile | null = null;
  protected step: 1 | 2 = 1;
  protected submitted = false;
  protected isSubmitting = false;

  protected readonly registrationForm = this.formBuilder.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.minLength(3)]],
      document: ['', [Validators.required, Validators.pattern(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\(\d{2}\) \d{4,5}-\d{4}$/)]],
      specialty: [''],
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  constructor() {
    const profile = this.route.snapshot.queryParamMap.get('profile');
    if (profile === 'client' || profile === 'technician') {
      this.selectProfile(profile);
    }
  }

  protected selectProfile(profile: Profile): void {
    this.profile = profile;
    this.registrationForm.controls.specialty.setValidators(
      profile === 'technician' ? Validators.required : null,
    );
    this.registrationForm.controls.specialty.updateValueAndValidity();
    this.step = 2;
  }

  protected formatDocument(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 11);
    const formatted = digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/^(\d{3})\.(\d{3})\.(\d{3})(\d{1,2})$/, '$1.$2.$3-$4');

    input.value = formatted;
    this.registrationForm.controls.document.setValue(formatted);
  }

  protected formatPhone(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 11);
    let formatted = digits;

    if (digits.length > 2) {
      const areaCode = digits.slice(0, 2);
      const subscriberNumber = digits.slice(2);
      const prefixLength = digits.length > 10 ? 5 : 4;
      const prefix = subscriberNumber.slice(0, prefixLength);
      const suffix = subscriberNumber.slice(prefixLength);
      formatted = `(${areaCode}) ${prefix}${suffix ? `-${suffix}` : ''}`;
    }

    input.value = formatted;
    this.registrationForm.controls.phone.setValue(formatted);
  }

  protected returnToProfileSelection(): void {
    this.step = 1;
    this.submitted = false;
  }

  protected submitRegistration(): void {
    this.registrationForm.markAllAsTouched();
    if (this.registrationForm.invalid || !this.profile || this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const { name, document, email, phone, specialty, password } =
      this.registrationForm.getRawValue();

    this.http
      .post(apiUrl('/usuarios'), {
        nome: name,
        email: email.trim().toLocaleLowerCase('pt-BR'),
        senha: password,
        cpf: document,
        endereco: 'Não informado',
        telefone: phone,
        cargo: this.profile === 'technician' ? specialty : undefined,
        tipo_usuario: this.profile === 'client' ? 'Cliente' : 'Funcionario',
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.submitted = true;
          void this.router.navigate(['/login']);
        },
        error: (err) => {
          this.isSubmitting = false;
          alert(
            err?.status === 500
              ? 'Este e-mail ou CPF já está cadastrado.'
              : err?.error?.message || 'Erro ao realizar cadastro.',
          );
     },
    });
  }
}