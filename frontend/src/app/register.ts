import { Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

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

  protected profile: Profile | null = null;
  protected step: 1 | 2 = 1;
  protected submitted = false;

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
    if (this.registrationForm.invalid || !this.profile) {
      return;
    }
    this.submitted = true;
  }
}
