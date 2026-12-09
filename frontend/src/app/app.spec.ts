import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { LoginPage } from './login';
import { RegistrationPage } from './register';
import { TechnicianPage } from './technician';
import { WorkspacePage } from './workspace';

describe('Sistech frontend', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          { path: 'login', component: LoginPage },
          { path: 'register', component: RegistrationPage },
          { path: 'technician', component: TechnicianPage },
          { path: 'dashboard', component: WorkspacePage },
        ]),
      ],
    });
  });

  it('renders the Sistech login name', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('SISTECH');
  });

  it('renders the registration page', () => {
    const fixture = TestBed.createComponent(RegistrationPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Escolha seu perfil');
  });

  it('renders the technician workspace', () => {
    const fixture = TestBed.createComponent(TechnicianPage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Área do técnico');
  });

  it('renders the administrative workspace', () => {
    const fixture = TestBed.createComponent(WorkspacePage);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('SISTECH');
  });
});
