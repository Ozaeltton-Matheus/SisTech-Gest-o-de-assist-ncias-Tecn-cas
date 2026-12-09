import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';
import { apiUrl } from './api-url';

function normalizeRole(role: unknown): string {
  const value = String(role ?? '').toUpperCase();
  if (value === 'CLIENTE' || value === 'CLIENT') return 'CLIENTE';
  if (value === 'FUNCIONARIO' || value === 'TÉCNICO' || value === 'TECNICO' || value === 'TECHNICIAN') {
    return 'FUNCIONARIO';
  }
  if (value === 'ADMIN' || value === 'ADMINISTRADOR') return 'ADMIN';
  return value;
}

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const router = inject(Router);
  const http = inject(HttpClient);
  const allowedRoles = (route.data['roles'] as string[] | undefined ?? []).map(normalizeRole);
  const token = localStorage.getItem('sistech-token');

  if (!token) {
    return router.createUrlTree(['/acesso-negado']);
  }

  const storedRole = normalizeRole(localStorage.getItem('sistech-role'));
  if (storedRole && allowedRoles.includes(storedRole)) {
    return true;
  }

  let payload: { sub?: number; email?: string };
  try {
    payload = JSON.parse(atob(token.split('.')[1]));
  } catch {
    return router.createUrlTree(['/acesso-negado']);
  }

  const headers = { Authorization: `Bearer ${token}` };
  const email = payload.email ?? localStorage.getItem('sistech-email');
  if (!email) {
    return router.createUrlTree(['/acesso-negado']);
  }

  return http
    .get<{ email?: string; tipo_usuario?: string }[]>(apiUrl('/usuarios'), { headers })
    .pipe(
      map((usuarios) => {
        const usuario = (usuarios ?? []).find((item) =>
          String(item.email ?? '').toLocaleLowerCase() === String(email).toLocaleLowerCase(),
        );
        if (!usuario) {
          return router.createUrlTree(['/acesso-negado']);
        }
        const role = normalizeRole(usuario.tipo_usuario);
        localStorage.setItem('sistech-role', role);
        return allowedRoles.includes(role) || router.createUrlTree(['/acesso-negado']);
      }),
      catchError(() => of(router.createUrlTree(['/acesso-negado']))),
    );
};
