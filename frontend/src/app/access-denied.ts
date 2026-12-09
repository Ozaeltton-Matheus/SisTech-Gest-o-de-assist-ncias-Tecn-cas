import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-access-denied',
  imports: [RouterLink],
  template: `
    <main class="min-h-screen bg-[#f4f6fa] px-5 py-16 text-center">
      <section class="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
        <span class="mx-auto grid size-14 place-items-center rounded-full bg-rose-50 text-2xl text-rose-700">!</span>
        <h1 class="mt-5 text-2xl font-semibold text-[#172b3d]">Acesso negado</h1>
        <p class="mt-3 text-sm leading-6 text-slate-600">
          Você não possui permissão para acessar esta tela.
        </p>
        <a class="primary-button mt-6 inline-flex items-center justify-center no-underline" routerLink="/login">
          Voltar para o login
        </a>
      </section>
    </main>
  `,
})
export class AccessDeniedPage {}
