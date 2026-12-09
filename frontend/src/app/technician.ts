import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { apiUrl } from './api-url';

type TechnicianView = 'home' | 'orders' | 'schedule' | 'profile';

interface TechnicianOrder {
  id: string;
  device: string;
  customer: string;
  status: string;
  detail: string;
}

@Component({
  selector: 'app-technician',
  imports: [FormsModule, RouterLink],
  templateUrl: './technician.html',
})
export class TechnicianPage {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected activeView: TechnicianView = 'home';
  protected toast = '';
  protected readonly technicianName = 'Técnico';
  protected readonly menu: { id: TechnicianView; label: string; icon: string }[] = [
    { id: 'home', label: 'Início', icon: '▦' },
    { id: 'orders', label: 'Minhas ordens', icon: '▤' },
    { id: 'schedule', label: 'Minha agenda', icon: '▣' },
    { id: 'profile', label: 'Perfil e especialidades', icon: '♙' },
  ];

  protected orders: TechnicianOrder[] = [];
  protected appointments: { time: string; customer: string; order: string; status: string }[] = [];

  protected profileName = this.technicianName;
  protected specialty = 'Smartphones e tablets';

  constructor() {
    this.loadOrders();
    this.loadProfile();
  }

  protected get pageTitle(): string {
    return this.menu.find((item) => item.id === this.activeView)?.label ?? 'Início';
  }

  protected openView(view: TechnicianView): void {
    this.activeView = view;
    this.toast = '';
  }

  protected updateOrderStatus(order: TechnicianOrder, status: string): void {
    const id = Number(order.id.replace(/\D/g, ''));
    const token = localStorage.getItem('sistech-token');
    const statusMap: Record<string, string> = {
      Concluída: 'PRONTO',
      Entregue: 'ENTREGUE',
      'Em reparo': 'EM_REPARO',
    };
    this.http.patch(
      apiUrl(`/ordens-servico/${id}/status`),
      { status: statusMap[status] ?? status },
      { headers: { Authorization: `Bearer ${token}` } },
    ).subscribe({
      next: () => {
        order.status = status;
        this.showToast(`${order.id} atualizado para "${status}".`);
      },
      error: () => this.showToast('Não foi possível atualizar a ordem no backend.'),
    });
  }

  protected completeAppointment(appointment: (typeof this.appointments)[number]): void {
    appointment.status = 'Realizado';
    this.showToast(`Atendimento de ${appointment.customer} concluído.`);
  }

  protected saveProfile(): void {
    if (!this.profileName.trim() || !this.specialty) {
      this.showToast('Informe seu nome e uma especialidade para salvar.');
      return;
    }
    const token = localStorage.getItem('sistech-token');
    const payload = JSON.parse(atob(token!.split('.')[1]));
    this.http.patch(
      apiUrl(`/usuarios/${payload.sub}`),
      { nome: this.profileName, cargo: this.specialty },
      { headers: { Authorization: `Bearer ${token}` } },
    ).subscribe({
      next: () => this.showToast('Perfil atualizado.'),
      error: () => this.showToast('Não foi possível atualizar o perfil.'),
    });
  }

  private loadOrders(): void {
    const token = localStorage.getItem('sistech-token');
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    this.http.get<any[]>(apiUrl('/ordens-servico'), { headers }).subscribe({
      next: (ordens) => {
        const statusMap: Record<string, string> = {
          RECEBIDO: 'Recebida',
          EM_ANALISE: 'Em diagnóstico',
          EM_REPARO: 'Em reparo',
          AGUARDANDO_PECA: 'Aguardando peça',
          PRONTO: 'Concluída',
          ENTREGUE: 'Entregue',
        };
        this.orders = (ordens ?? []).map((ordem) => ({
          id: `OS #${ordem.id_os}`,
          device: ordem.aparelhos?.descricao ?? 'Aparelho',
          customer: ordem.clientes?.nome ?? 'Cliente',
          status: statusMap[ordem.status_atual] ?? ordem.status_atual,
          detail: ordem.diagnosticos?.[0]?.descricao ??
            ordem.defeito_relatado ??
            'Sem diagnóstico registrado.',
        }));
      },
      error: () => this.showToast('Não foi possível carregar as ordens de serviço.'),
    });
  }

  private loadProfile(): void {
    const token = localStorage.getItem('sistech-token');
    if (!token) return;
    const payload = JSON.parse(atob(token.split('.')[1]));
    const headers = { Authorization: `Bearer ${token}` };
    this.http.get<any>(apiUrl(`/usuarios/${payload.sub}`), { headers }).subscribe({
      next: (usuario) => {
        this.profileName =
          usuario?.funcionarios?.[0]?.nome ||
          usuario?.funcionario?.nome ||
          usuario?.nome ||
          this.profileName;
        this.specialty =
          usuario?.funcionarios?.[0]?.cargo ||
          usuario?.funcionario?.cargo ||
          this.specialty;
      },
    });
  }

  protected showToast(message: string): void {
    this.toast = message;
  }

  protected logout(): void {
    localStorage.removeItem('sistech-token');
    localStorage.removeItem('sistech-role');
    localStorage.removeItem('sistech-email');
    void this.router.navigateByUrl('/login');
  }
}
