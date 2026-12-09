import { OrdensServicoService, OrdemServico } from './ordens-servico.service';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { RepairRequestService } from './repair-request';

type Page =
  | 'dashboard'
  | 'clients'
  | 'devices'
  | 'technicians'
  | 'services'
  | 'orders'
  | 'appointments'
  | 'budgets'
  | 'payments'
  | 'order-detail'
  | 'portal'
  | 'portal-request'
  | 'portal-budget';

type ListPage = Exclude<Page, 'dashboard' | 'order-detail' | 'portal' | 'portal-request' | 'portal-budget'>;

interface Item {
  id: string;
  name: string;
  detail: string;
  category: string;
  status: string;
  value: string;
  customer: string;
  date: string;
}

@Component({
  selector: 'app-workspace',
  imports: [FormsModule, RouterLink],
  templateUrl: './workspace.html',
})
export class WorkspacePage {
  // 1 = localhost (teste local) | 2 = Render (producao/remoto)
  private readonly ambienteApi: 1 | 2 = 1;

  private get apiUrl(): string {
    return this.ambienteApi === 1
      ? 'http://localhost:3000'
      : 'http://localhost:3000';
  }

  private readonly router = inject(Router);
  private readonly ordensServicoService = inject(OrdensServicoService);
  private readonly repairRequests = inject(RepairRequestService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly http = inject(HttpClient);
  protected activePage: Page = 'dashboard';
  protected currentUserName = 'Usuário';
  protected isClientUser = false;
  protected currentUserRoleLabel = 'Usuário';

  protected searchTerm = '';
  protected statusFilter = 'Todos';
  protected selectedItem: Item | null = null;
  protected showCreateDialog = false;
  protected isMobileMenuOpen = false;
  protected toast = '';
  protected draft: Record<string, string> = {};
  protected deviceClients: any[] = [];
  protected deviceBrands: any[] = [];
  protected deviceTypes: any[] = [];
  protected deviceModels: any[] = [];
  protected portalApproved = false;
  protected portalConsent = false;
  protected notificationOpen = false;
  protected profileOpen = false;
  protected editingItemId = '';
  protected editDraft = { name: '', detail: '' };
  protected paymentAmount = '';
  protected paymentMethod = 'Pix';
  protected paymentDate = '';
  protected repairDevice = '';
  protected repairProblem = '';
  private toastTimer = 0;

  protected readonly navigation: { page: Page; label: string; icon: string }[] = [
    { page: 'dashboard', label: 'Dashboard', icon: '▦' },
    { page: 'clients', label: 'Clientes', icon: '♧' },
    { page: 'devices', label: 'Aparelhos', icon: '▯' },
    { page: 'technicians', label: 'Técnicos', icon: '⚒' },
    { page: 'services', label: 'Serviços', icon: '⌁' },
    { page: 'orders', label: 'Ordens de serviço', icon: '▤' },
    { page: 'appointments', label: 'Agendamentos', icon: '▦' },
    { page: 'budgets', label: 'Orçamentos', icon: '▱' },
    { page: 'payments', label: 'Pagamentos', icon: '＄' },
  ];

  protected readonly records: Record<ListPage, Item[]> = {
    clients: [],
    devices: [],
    technicians: [],
    services: [],
    orders: [],
    appointments: [],
    budgets: [],
    payments: [],
  };

  constructor() {
    this.syncPage(this.router.url);
    this.loadCurrentUser();
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe((event) => {
        this.syncPage((event as NavigationEnd).urlAfterRedirects);
        this.cdr.detectChanges();
      });
  }

  protected get pageTitle(): string {
    if (this.activePage === 'order-detail') return 'Detalhe da ordem de serviço';
    if (this.activePage === 'portal') return 'Meus reparos';
    if (this.activePage === 'portal-request') return 'Solicitar conserto';
    if (this.activePage === 'portal-budget') return 'Orçamento';
    return this.navigation.find((item) => item.page === this.activePage)?.label ?? 'Portal do cliente';
  }

  protected get isPortalArea(): boolean {
    return (
      this.activePage === 'portal' ||
      this.activePage === 'portal-request' ||
      this.activePage === 'portal-budget'
    );
  }

  protected get pageDescription(): string {
    const descriptions: Partial<Record<Page, string>> = {
      dashboard: 'Acompanhe o movimento da sua assistência em um só lugar.',
      clients: 'Gerencie contatos, aparelhos e histórico de atendimento.',
      devices: 'Identifique cada equipamento e acompanhe seu vínculo com o cliente.',
      technicians: 'Organize sua equipe, especialidades e ordens atribuídas.',
      services: 'Gerencie serviços, valores de mão de obra e prazos.',
      orders: 'Acompanhe cada reparo da entrada à entrega ao cliente.',
      appointments: 'Planeje retiradas, recebimentos e atendimentos da equipe.',
      budgets: 'Revise orçamentos e acompanhe as aprovações dos clientes.',
      payments: 'Controle recebimentos, saldos em aberto e comprovantes.',
    };
    return descriptions[this.activePage] ?? '';
  }

  protected get filteredItems(): Item[] {
    if (!this.isListPage(this.activePage)) return [];
    const search = this.searchTerm.trim().toLocaleLowerCase('pt-BR');
    return this.records[this.activePage].filter((item) => {
      const matchesSearch =
        !search ||
        `${item.id} ${item.name} ${item.detail} ${item.category} ${item.customer}`
          .toLocaleLowerCase('pt-BR')
          .includes(search);
      const matchesStatus =
        this.statusFilter === 'Todos' ||
        item.status.toLocaleLowerCase('pt-BR').includes(this.statusFilter.toLocaleLowerCase('pt-BR'));
      return matchesSearch && matchesStatus;
    });
  }

  protected get activeItem(): Item | null {
    if (this.selectedItem) return this.selectedItem;
    if (this.activePage === 'order-detail') return this.records.orders[0] ?? null;
    return this.filteredItems[0] ?? null;
  }

  protected get orderStageIndex(): number {
    const status = (this.activeItem?.status ?? '').toLocaleLowerCase('pt-BR');
    if (status.includes('entreg') || status.includes('conclu')) return 5;
    if (status.includes('pronto')) return 4;
    if (status.includes('reparo') || status.includes('peça')) return 3;
    if (status.includes('aprova')) return 2;
    if (status.includes('diagn')) return 1;
    return 0;
  }

  protected get createLabel(): string {
    const labels: Partial<Record<Page, string>> = {
      clients: 'Novo cliente',
      devices: 'Cadastrar aparelho',
      technicians: 'Cadastrar técnico',
      services: 'Novo serviço',
      orders: 'Nova ordem de serviço',
      appointments: 'Novo agendamento',
      budgets: 'Novo orçamento',
      payments: 'Registrar pagamento',
    };
    return labels[this.activePage] ?? 'Novo registro';
  }

  protected get createFields(): { key: string; label: string; placeholder: string }[] {
    const fields: Partial<Record<Page, { key: string; label: string; placeholder: string }[]>> = {
      clients: [
        { key: 'name', label: 'Nome completo', placeholder: 'Nome do cliente' },
        { key: 'detail', label: 'E-mail e telefone', placeholder: 'email@exemplo.com · telefone' },
      ],
      devices: [
        { key: 'name', label: 'Aparelho', placeholder: 'Marca e modelo' },
        { key: 'customer', label: 'Cliente', placeholder: 'Nome do cliente' },
        { key: 'category', label: 'Categoria', placeholder: 'Smartphone, notebook...' },
        { key: 'detail', label: 'Número de série', placeholder: 'Número de série' },
      ],
      technicians: [
        { key: 'name', label: 'Nome do técnico', placeholder: 'Nome completo' },
        { key: 'detail', label: 'Contato e especialidade', placeholder: 'Telefone · Especialidade' },
      ],
      services: [
        { key: 'name', label: 'Nome do serviço', placeholder: 'Ex.: Troca de tela' },
        { key: 'category', label: 'Categoria', placeholder: 'Ex.: Smartphone' },
        { key: 'value', label: 'Valor de mão de obra', placeholder: 'R$ 0,00' },
        { key: 'detail', label: 'Descrição e prazo', placeholder: 'Descrição do serviço e prazo' },
      ],
      orders: [
        { key: 'customer', label: 'Cliente', placeholder: 'Nome do cliente' },
        { key: 'name', label: 'Aparelho', placeholder: 'Marca e modelo' },
        { key: 'detail', label: 'Problema informado', placeholder: 'Descreva o problema' },
      ],
      appointments: [
        { key: 'customer', label: 'Cliente', placeholder: 'Nome do cliente' },
        { key: 'detail', label: 'Tipo de atendimento', placeholder: 'Recebimento, retirada...' },
        { key: 'date', label: 'Data e horário', placeholder: 'Data e horário' },
      ],
      budgets: [
        { key: 'customer', label: 'Cliente', placeholder: 'Nome do cliente' },
        { key: 'detail', label: 'Descrição do orçamento', placeholder: 'Serviço e peças' },
        { key: 'value', label: 'Valor total', placeholder: 'R$ 0,00' },
      ],
      payments: [
        { key: 'customer', label: 'Cliente / ordem de serviço', placeholder: 'Cliente · OS #0000' },
        { key: 'value', label: 'Valor recebido', placeholder: 'R$ 0,00' },
        { key: 'category', label: 'Forma de pagamento', placeholder: 'Pix, cartão ou dinheiro' },
        { key: 'date', label: 'Data do recebimento', placeholder: 'DD/MM/AAAA' },
      ],
    };
    return fields[this.activePage] ?? [];
  }

  protected navigate(page: Page): void {
    if (this.isClientUser && !this.clientPages.includes(page)) {
      page = 'portal';
    }
    this.searchTerm = '';
    this.statusFilter = 'Todos';
    this.selectedItem = null;
    this.activePage = page;
    this.isMobileMenuOpen = false;
    this.cdr.detectChanges();
    void this.router.navigateByUrl(`/${page}`);
  }

  protected updateDraft(field: string, event: Event): void {
    const target = event.target;
    if (target && 'value' in target && typeof target.value === 'string') {
      this.draft[field] = target.value;
    }
  }

protected openCreateDialog(): void {
    this.draft = {};
    this.showCreateDialog = true;
    if (this.activePage === 'devices') this.loadDeviceOptions();
    this.cdr.detectChanges();
  }

  protected closeCreateDialog(): void {
    this.showCreateDialog = false;
    this.cdr.detectChanges();
  }

  protected saveRecord(): void {
    if (!this.isListPage(this.activePage)) return;

    if (this.activePage === 'devices') {
      const token = localStorage.getItem('sistecnica-token');
      if (!token) {
        this.showToast('Sua sessão expirou. Faça login novamente.');
        return;
      }

      const payload = {
        id_cliente: Number(this.draft['id_cliente']),
        id_tipo: Number(this.draft['id_tipo']),
        id_marca: Number(this.draft['id_marca']),
        id_modelo: Number(this.draft['id_modelo']),
        descricao: this.draft['descricao']?.trim() || '',
      };

      if (
        !Number.isInteger(payload.id_cliente) || payload.id_cliente <= 0 ||
        !Number.isInteger(payload.id_tipo) || payload.id_tipo <= 0 ||
        !Number.isInteger(payload.id_marca) || payload.id_marca <= 0 ||
        !Number.isInteger(payload.id_modelo) || payload.id_modelo <= 0 ||
        !payload.descricao
      ) {
        this.showToast('Selecione cliente, tipo, marca e modelo e informe a descrição.');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      this.http.post(`${this.apiUrl}/aparelhos`, payload, { headers }).subscribe({
        next: () => {
          this.showCreateDialog = false;
          this.draft = {};
          this.showToast('Aparelho cadastrado no banco de dados!');
          this.loadDevices();
        },
        error: (erro) => {
          console.error('Erro ao cadastrar aparelho:', erro);
          const mensagem = erro?.error?.message;
          this.showToast(Array.isArray(mensagem) ? mensagem.join(' ') : mensagem || 'Erro ao cadastrar aparelho. Confira os dados.');
        },
      });
      return;
    }
    if (this.activePage === 'orders') {
      const cliente = this.draft['customer']?.trim();
      const equipamento = this.draft['name']?.trim();
      const defeitoRelatado = this.draft['detail']?.trim();

      if (!cliente || !equipamento || !defeitoRelatado) {
        this.showToast('Preencha todos os campos da ordem de serviço.');
        return;
      }

      this.ordensServicoService
        .criar({ cliente, equipamento, defeitoRelatado })
        .subscribe({
          next: (ordem) => {
            const item = this.converterOrdem(ordem);

            this.records.orders.unshift(item);
            this.selectedItem = item;
            this.showCreateDialog = false;
            this.draft = {};

            this.showToast('Ordem de serviço cadastrada com sucesso.');
            this.cdr.detectChanges();
          },
          error: (erro) => {
            console.error('Erro ao cadastrar ordem de serviço:', erro);
            this.showToast(
              'Não foi possível cadastrar a ordem. Confira os dados e o backend.',
            );
            this.cdr.detectChanges();
          },
        });

      return;
    }

    const name = this.draft['name']?.trim() || this.draft['customer']?.trim();
    if (!name) {
      this.showToast('Preencha pelo menos o nome do registro.');
      return;
    }

    if (this.activePage === 'services') {
      const token = localStorage.getItem('sistecnica-token');
      const headers = { Authorization: `Bearer ${token}` };
      const valorNumerico =
        Number(
          String(this.draft['value'] || '0')
            .replace(/[^\d,.-]/g, '')
            .replace(',', '.'),
        ) || 0;

      const payload = {
        nome: name,
        descricao: this.draft['detail']?.trim() || 'Serviço cadastrado',
        categoria: this.draft['category']?.trim() || 'Geral',
        valor: valorNumerico,
      };

      this.http.post(`${this.apiUrl}/ordens-servico`, payload, { headers }).subscribe({
        next: () => {
          this.showCreateDialog = false;
          this.showToast('Serviço salvo no banco de dados!');
          this.loadServices();
          this.cdr.detectChanges();
        },
        error: () => {
          this.showToast('Erro ao salvar no banco. Verifique os campos.');
          this.cdr.detectChanges();
        },
      });
      return;
    }

    if (this.activePage === 'devices') {
  const token = localStorage.getItem('sistecnica-token');
  const nome = (this.draft['name'] || this.draft['nome'] || '').trim();
  const descricao = (this.draft['detail'] || this.draft['descricao'] || nome).trim();
  const id_cliente = Number(this.draft['id_cliente'] || Number(localStorage.getItem('sistecnica-user-id') || 0) || 0);
  const id_tipo = Number(this.draft['id_tipo'] || 1);
  const id_marca = Number(this.draft['id_marca'] || 1);
  const id_modelo = Number(this.draft['id_modelo'] || 1);

  if (!token) {
    this.showToast('Sessão expirada. Faça login novamente.');
    return;
  }

  this.http.post<any>(
    `${this.apiUrl}/aparelhos`,
    { nome, descricao, id_cliente, id_tipo, id_marca, id_modelo },
    { headers: { Authorization: `Bearer ${token}` } },
  ).subscribe({
    next: () => {
      this.showCreateDialog = false;
      this.draft = {};
      this.showToast('Aparelho salvo no banco com sucesso.');
      this.loadServices();
      this.cdr.detectChanges();
    },
    error: (err) => {
      const msg = err?.error?.message || 'Erro ao cadastrar aparelho no banco.';
      this.showToast(Array.isArray(msg) ? msg.join(' · ') : msg);
      this.cdr.detectChanges();
    },
  });
  return;
}

const list = this.records[this.activePage];
    const row: Item = {
      id: `${this.activePage.slice(0, 3).toUpperCase()}-${String(Date.now()).slice(-4)}`,
      name,
      detail: this.draft['detail']?.trim() || this.draft['category']?.trim() || 'Registro adicionado nesta demonstração',
      category: this.draft['category']?.trim() || '—',
      status:
        this.activePage === 'payments'
          ? 'Pendente'
          : this.activePage === 'appointments'
            ? 'Confirmado'
            : this.activePage === 'budgets'
              ? 'Pendente'
              : 'Ativo',
      value: this.draft['value']?.trim() || 'A definir',
      customer: this.draft['customer']?.trim() || name,
      date: this.draft['date']?.trim() || '14/10/2026',
    };
    list.unshift(row);
    this.selectedItem = row;
    this.showCreateDialog = false;
    this.showToast('Registro adicionado à lista desta demonstração.');
    this.cdr.detectChanges();
  }

  private carregarOrdens(): void {
    this.ordensServicoService.listar().subscribe({
      next: (ordens) => {
        const itens = ordens.map((ordem) => this.converterOrdem(ordem));

        this.records.orders.splice(
          0,
          this.records.orders.length,
          ...itens,
        );
        this.cdr.detectChanges();
      },
      error: () => {
        this.showToast(
          'Não foi possível carregar as ordens. Verifique se o backend está ativo.',
        );
        this.cdr.detectChanges();
      },
    });
  }

  private converterOrdem(ordem: OrdemServico): Item {
    const statusMap: Record<string, string> = {
      RECEBIDO: 'Recebida',
      EM_ANALISE: 'Em diagnóstico',
      EM_REPARO: 'Em reparo',
      AGUARDANDO_PECA: 'Aguardando peça',
      PRONTO: 'Pronta',
      ENTREGUE: 'Entregue',
    };

    const valorTotal =
      (ordem.valorMaoDeObra ?? 0) + (ordem.valorPecas ?? 0);

    return {
      id: `OS #${ordem.id}`,
      name: ordem.cliente,
      detail: `${ordem.equipamento} · ${ordem.defeitoRelatado}`,
      category: ordem.diagnostico ?? 'Sem diagnóstico',
      status: statusMap[ordem.status] ?? ordem.status ?? 'Recebida',
      value:
        ordem.valorMaoDeObra !== undefined ||
          ordem.valorPecas !== undefined
          ? valorTotal.toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          })
          : 'A definir',
      customer: ordem.cliente,
      date: new Date(ordem.criadaEm).toLocaleDateString('pt-BR'),
    };
  }

  protected chooseItem(item: Item): void {
    this.selectedItem = item;
    this.cdr.detectChanges();
  }

  protected startEdit(item: Item): void {
    this.selectedItem = item;
    this.editingItemId = item.id;
    this.editDraft = { name: item.name, detail: item.detail };
    this.cdr.detectChanges();
  }

  protected updateEditDraft(field: 'name' | 'detail', event: Event): void {
    const target = event.target;
    if (target && 'value' in target && typeof target.value === 'string') {
      this.editDraft[field] = target.value;
    }
  }

  protected saveEdit(item: Item): void {
    const name = this.editDraft.name.trim();
    if (!name) {
      this.showToast('O nome do registro não pode ficar vazio.');
      return;
    }

    if (this.activePage === 'services' && item.id.startsWith('SER-')) {
      const token = localStorage.getItem('sistecnica-token');
      const headers = { Authorization: `Bearer ${token}` };
      const id = item.id.replace('SER-', '');

      this.http
        .patch(
          `${this.apiUrl}/ordens-servico/${id}`,
          { nome: name, descricao: this.editDraft.detail.trim() },
          { headers },
        )
        .subscribe({
          next: () => {
            this.editingItemId = '';
            this.showToast('Serviço atualizado no banco!');
            this.loadServices();
            this.cdr.detectChanges();
          },
          error: () => {
            this.showToast('Erro ao atualizar serviço.');
            this.cdr.detectChanges();
          },
        });
      return;
    }

    if (
      (this.activePage === 'clients' && item.id.startsWith('CLI-')) ||
      (this.activePage === 'technicians' && item.id.startsWith('TEC-'))
    ) {
      const headers = { Authorization: `Bearer ${localStorage.getItem('sistecnica-token')}` };
      const id = item.id.replace(/^(CLI-|TEC-)/, '');
      const p = this.editDraft.detail.split('·').map((s) => s.trim());
      const body: Record<string, string> = { nome: name };
      if (p[0]?.includes('@')) body['email'] = p[0];
      else if (p[0]) body['telefone'] = p[0];
      if (this.activePage === 'clients' && p[1] && p[1] !== 'Sem telefone') body['telefone'] = p[1];
      if (this.activePage === 'technicians' && p[1]) body['cargo'] = p[1];
      this.http.patch(`${this.apiUrl}/usuarios/${id}`, body, { headers }).subscribe({
        next: () => {
          this.editingItemId = '';
          this.showToast('Usuário atualizado!');
          this.loadCurrentUser();
          this.cdr.detectChanges();
        },
        error: () => {
          this.showToast('Erro ao atualizar usuário.');
          this.cdr.detectChanges();
        },
      });
      return;
    }

    this.showToast('Edição disponível apenas para registros persistidos na API.');
    this.cdr.detectChanges();
  }

  protected deleteRecord(item: Item): void {
    const headers = { Authorization: `Bearer ${localStorage.getItem('sistecnica-token')}` };
    if (this.activePage === 'services' && item.id.startsWith('SER-')) {
      const id = item.id.replace('SER-', '');
      this.http.delete(`${this.apiUrl}/ordens-servico/${id}`, { headers }).subscribe({
        next: () => {
          this.showToast('Serviço removido!');
          this.loadServices();
          this.cdr.detectChanges();
        },
        error: () => {
          this.showToast('Erro ao remover serviço.');
          this.cdr.detectChanges();
        },
      });
    } else if (
      (this.activePage === 'clients' && item.id.startsWith('CLI-')) ||
      (this.activePage === 'technicians' && item.id.startsWith('TEC-'))
    ) {
      const id = item.id.replace(/^(CLI-|TEC-)/, '');
      this.http.delete(`${this.apiUrl}/usuarios/${id}`, { headers }).subscribe({
        next: () => {
          this.showToast('Usuário removido!');
          this.loadCurrentUser();
          this.cdr.detectChanges();
        },
        error: () => {
          this.showToast('Erro ao remover usuário.');
          this.cdr.detectChanges();
        },
      });
    }
  }

  protected cancelEdit(): void {
    this.editingItemId = '';
    this.cdr.detectChanges();
  }

  protected openOrder(item: Item): void {
    this.selectedItem = item;
    this.cdr.detectChanges();
    void this.router.navigateByUrl('/order-detail');
  }

  protected updateStatus(item: Item, status: string, message: string): void {
    item.status = status;
    this.selectedItem = item;
    this.showToast(message);
    this.cdr.detectChanges();
  }

  protected approveBudget(item: Item): void {
    this.updateStatus(item, 'Aprovado', `${item.id} aprovado.`);
  }

  protected rejectBudget(item: Item): void {
    this.updateStatus(item, 'Recusado', `${item.id} marcado como recusado.`);
  }

  protected confirmPayment(): void {
    const amount = Number(this.paymentAmount.trim().replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      this.showToast('Informe um valor recebido válido.');
      return;
    }

    const payment = this.activeItem;
    if (!payment || !this.isListPage(this.activePage) || this.activePage !== 'payments') {
      this.showToast('Selecione um pagamento antes de registrar o recebimento.');
      return;
    }

    payment.value = amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    payment.category = this.paymentMethod;
    payment.date = this.paymentDate
      ? new Date(`${this.paymentDate}T12:00:00`).toLocaleDateString('pt-BR')
      : new Date().toLocaleDateString('pt-BR');
    this.updateStatus(payment, 'Pago', 'Recebimento confirmado.');
    this.paymentAmount = '';
  }

  protected selectPayment(item: Item): void {
    this.selectedItem = item;
    this.showToast('Pagamento selecionado. Informe o valor recebido para confirmar.');
    this.cdr.detectChanges();
  }

  protected setPortalConsent(event: Event): void {
    const target = event.target;
    if (target && 'checked' in target && typeof target.checked === 'boolean') {
      this.portalConsent = target.checked;
    }
  }

  protected approvePortalBudget(): void {
    if (!this.portalConsent) {
      this.showToast('Marque a confirmação do orçamento antes de aprovar.');
      return;
    }

    this.portalApproved = true;
    this.showToast('Aprovação registrada.');
    this.cdr.detectChanges();
  }

  protected submitRepairRequest(): void {
    const device = this.repairDevice.trim();
    const problem = this.repairProblem.trim();
    if (!device || problem.length < 10) {
      this.showToast('Informe o aparelho e descreva o problema com pelo menos 10 caracteres.');
      return;
    }

    const request = this.repairRequests.submit({
      customer: this.currentUserName,
      device,
      problem,
    });
    this.repairDevice = '';
    this.repairProblem = '';
    this.showToast(`${request.id} enviada para avaliação da equipe técnica.`);
    this.cdr.detectChanges();
  }

  protected printPage(): void {
    window.print();
  }

  protected exportRecords(): void {
    if (!this.isListPage(this.activePage)) return;

    const rows = [
      ['Código', 'Nome', 'Detalhes', 'Categoria', 'Situação', 'Valor', 'Cliente', 'Data'],
      ...this.filteredItems.map((item) => [
        item.id,
        item.name,
        item.detail,
        item.category,
        item.status,
        item.value,
        item.customer,
        item.date,
      ]),
    ];
    const csv = `\uFEFF${rows
      .map((row) =>
        row.map((value) => `"${value.replaceAll('"', '""')}"`).join(';'),
      )
      .join('\r\n')}`;
    const link = document.createElement('a');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.href = url;
    link.download = `sistecnica-${this.activePage}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.showToast(`${this.filteredItems.length} registros exportados para CSV.`);
  }

  protected logout(): void {
    localStorage.removeItem('sistecnica-token');
    void this.router.navigateByUrl('/login');
  }

  protected statusClass(status: string): string {
    const normalized = status.toLocaleLowerCase('pt-BR');
    if (
      normalized.includes('aprov') ||
      normalized.includes('pago') ||
      normalized.includes('conclu') ||
      normalized.includes('entreg') ||
      normalized.includes('realizado') ||
      normalized === 'ativo'
    ) {
      return 'badge badge-green';
    }
    if (normalized.includes('atras') || normalized.includes('recus') || normalized.includes('cancel')) {
      return 'badge badge-red';
    }
    if (normalized.includes('pend') || normalized.includes('aguard')) return 'badge badge-amber';
    if (normalized.includes('reparo') || normalized.includes('diagn') || normalized.includes('atendimento')) {
      return 'badge badge-blue';
    }
    return 'badge badge-gray';
  }

  protected showToast(message: string): void {
    this.toast = message;
    this.cdr.detectChanges();
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toast = '';
      this.cdr.detectChanges();
    }, 3200);
  }

  protected toggleNotifications(): void {
    this.notificationOpen = !this.notificationOpen;
    this.profileOpen = false;
    this.cdr.detectChanges();
  }

  protected toggleProfile(): void {
    this.profileOpen = !this.profileOpen;
    this.notificationOpen = false;
    this.cdr.detectChanges();
  }

  private syncPage(url: string): void {
    const path = url.split(/[?#]/)[0]?.split('/')[1] ?? 'dashboard';
    const pages: Page[] = [
      'dashboard',
      'clients',
      'devices',
      'technicians',
      'services',
      'orders',
      'appointments',
      'budgets',
      'payments',
      'order-detail',
      'portal',
      'portal-request',
      'portal-budget',
    ];
    const resolved = pages.includes(path as Page) ? (path as Page) : 'dashboard';
    this.activePage = this.isClientUser && !this.clientPages.includes(resolved) ? 'portal' : resolved;
    if (this.activePage === 'orders') {
      this.carregarOrdens();
    }
    if (this.activePage === 'devices') this.loadDevices();
    if (this.activePage !== 'order-detail') {
      this.selectedItem = null;
    }
    this.searchTerm = '';
    this.statusFilter = 'Todos';
  }

  private isListPage(page: Page): page is ListPage {
    return (
      page !== 'dashboard' &&
      page !== 'order-detail' &&
      page !== 'portal' &&
      page !== 'portal-request' &&
      page !== 'portal-budget'
    );
  }


private readonly clientPages: Page[] = ['portal', 'portal-request', 'portal-budget'];

private applyUserRole(usuario: any, payload: Record<string, unknown> | null): void {
  const rawTipo = String(
    usuario?.tipo_usuario ??
      usuario?.tipoUsuario ??
      usuario?.role ??
      payload?.['tipo_usuario'] ??
      payload?.['role'] ??
      '',
  ).toLowerCase();
  const hasClientProfile = Boolean(
    usuario?.clientes?.length || usuario?.cliente || rawTipo.includes('cliente'),
  );
  const hasStaffProfile = Boolean(
    usuario?.funcionarios?.length ||
      usuario?.funcionario ||
      rawTipo.includes('admin') ||
      rawTipo.includes('func') ||
      rawTipo.includes('tec'),
  );

  this.isClientUser = hasClientProfile && !hasStaffProfile;
  if (this.isClientUser) {
    this.currentUserRoleLabel = 'Cliente';
  } else if (rawTipo.includes('admin')) {
    this.currentUserRoleLabel = 'Administradora';
  } else if (rawTipo.includes('tec')) {
    this.currentUserRoleLabel = 'Técnico';
  } else if (rawTipo.includes('func')) {
    this.currentUserRoleLabel = 'Funcionário';
  } else {
    this.currentUserRoleLabel = 'Usuário';
  }

  if (this.isClientUser && !this.clientPages.includes(this.activePage)) {
    this.activePage = 'portal';
    void this.router.navigateByUrl('/portal');
  }
  this.cdr.detectChanges();
}

  protected get userInitials(): string {
    const parts = this.currentUserName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return this.currentUserName.slice(0, 2).toUpperCase();
  }

  private formatEmailName(email?: string): string {
    if (!email) return 'Usuário';
    return email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (letra) => letra.toUpperCase());
  }

  private decodeJwtPayload(token: string): Record<string, unknown> | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3 || !parts[1]) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
      return JSON.parse(atob(padded)) as Record<string, unknown>;
    } catch {
      return null;
    }
  }

  private loadCurrentUser(): void {
    this.loadServices();
    const token = localStorage.getItem('sistecnica-token');
    if (!token) return;

    const payload = this.decodeJwtPayload(token);
    const headers = { Authorization: `Bearer ${token}` };
    const emailFromToken = typeof payload?.['email'] === 'string' ? payload['email'] : undefined;
    const subFromToken =
      typeof payload?.['sub'] === 'string' || typeof payload?.['sub'] === 'number'
        ? String(payload['sub'])
        : undefined;

    this.currentUserName = this.formatEmailName(emailFromToken);
    if (subFromToken) {
      this.http.get<any>(`${this.apiUrl}/usuarios/${subFromToken}`, { headers }).subscribe({
        next: (usuario) => {
          this.currentUserName =
            usuario?.clientes?.[0]?.nome ||
            usuario?.funcionarios?.[0]?.nome ||
            usuario?.cliente?.nome ||
            usuario?.funcionario?.nome ||
            usuario?.nome ||
            this.formatEmailName(usuario?.email || emailFromToken);
          this.cdr.detectChanges();
        },
        error: () => {
          this.currentUserName = this.formatEmailName(emailFromToken);
          this.cdr.detectChanges();
        },
      });
    }

    this.http.get<any[]>(`${this.apiUrl}/usuarios`, { headers }).subscribe({
      next: (usuarios) => {
        const clientesReais: Item[] = [];
        const tecnicosReais: Item[] = [];

        for (const u of usuarios ?? []) {
          if (u.tipo_usuario === 'Cliente') {
            const nome = u.clientes?.[0]?.nome || u.cliente?.nome || u.nome || this.formatEmailName(u.email);
            clientesReais.push({
              id: `CLI-${u.id}`,
              name: nome,
              detail: `${u.email} · ${u.clientes?.[0]?.telefone || u.cliente?.telefone || 'Sem telefone'}`,
              category: 'Cadastrado no sistema',
              status: u.ativo === false ? 'Inativo' : 'Ativo',
              value: 'R$ 0,00',
              customer: nome,
              date: 'Hoje',
            });
          } else if (u.tipo_usuario === 'Funcionario') {
            const nome =
              u.funcionarios?.[0]?.nome || u.funcionario?.nome || u.nome || this.formatEmailName(u.email);
            tecnicosReais.push({
              id: `TEC-${u.id}`,
              name: nome,
              detail: `${u.funcionarios?.[0]?.telefone || u.funcionario?.telefone || u.email} · ${u.funcionarios?.[0]?.cargo || u.funcionario?.cargo || 'Técnico'}`,
              category: 'Equipe cadastrada',
              status: 'Disponível',
              value: '0 / 4',
              customer: nome,
              date: 'Hoje',
            });
          }
        }

        this.records.clients = clientesReais;
        this.records.technicians = tecnicosReais;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cdr.detectChanges();
      },
    });


    this.loadDevices();
  }

  private loadDeviceOptions(): void {
    const token = localStorage.getItem('sistecnica-token');
    if (!token) {
      this.showToast('Faça login novamente para cadastrar aparelhos.');
      return;
    }
    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<any[]>(`${this.apiUrl}/aparelhos/clientes`, { headers }).subscribe({
      next: (items) => { this.deviceClients = items ?? []; this.cdr.detectChanges(); },
      error: (erro) => { console.error('Erro ao carregar clientes para aparelhos:', erro); this.showToast('NÃ£o foi possÃ­vel carregar os clientes.'); },
    });
    this.http.get<any[]>(`${this.apiUrl}/aparelhos/marcas`, { headers }).subscribe({
      next: (items) => { this.deviceBrands = items ?? []; this.cdr.detectChanges(); },
      error: (erro) => { console.error('Erro ao carregar marcas:', erro); this.showToast('NÃ£o foi possÃ­vel carregar as marcas.'); },
    });
    this.http.get<any[]>(`${this.apiUrl}/aparelhos/tipos`, { headers }).subscribe({
      next: (items) => { this.deviceTypes = items ?? []; this.cdr.detectChanges(); },
      error: (erro) => { console.error('Erro ao carregar tipos:', erro); this.showToast('NÃ£o foi possÃ­vel carregar os tipos de aparelho.'); },
    });
    this.http.get<any[]>(`${this.apiUrl}/aparelhos/modelos`, { headers }).subscribe({
      next: (items) => { this.deviceModels = items ?? []; this.cdr.detectChanges(); },
      error: (erro) => { console.error('Erro ao carregar modelos:', erro); this.showToast('NÃ£o foi possÃ­vel carregar os modelos.'); },
    });
  }

  private loadDevices(): void {
    const token = localStorage.getItem('sistecnica-token');
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<any[]>(`${this.apiUrl}/aparelhos`, { headers }).subscribe({
      next: (aparelhos) => {
        const reais: Item[] = (aparelhos ?? []).map((a) => {
          const marca = a.marcas?.nome ?? a.marca?.nome ?? '';
          const modelo = a.modelos?.nome ?? a.modelo?.nome ?? '';
          const tipo = a.tipo_aparelhos?.nome ?? a.tipo_aparelho?.nome ?? 'Equipamento';
          return {
            id: `APL-${a.id_aparelho ?? a.id}`,
            name: `${marca} ${modelo}`.trim() || a.descricao || 'Aparelho',
            detail: `${tipo} Â· ${a.descricao || 'Sem descrição'}`,
            category: tipo,
            status: 'Cadastrado',
            value: '—',
            customer: a.cliente?.nome || 'Cliente',
            date: a.data_cadastro ? new Date(a.data_cadastro).toLocaleDateString('pt-BR') : 'Hoje',
          };
        });
        this.records.devices.splice(0, this.records.devices.length, ...reais);

        this.cdr.detectChanges();
      },
      error: (erro) => console.error('Erro ao carregar aparelhos:', erro),
    });
  }

  private loadServices(): void {
    const token = localStorage.getItem('sistecnica-token');
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    this.http.get<any[]>(`${this.apiUrl}/ordens-servico`, { headers }).subscribe({
      next: (servicos) => {
        this.records.services = (servicos ?? []).map((s) => ({
          id: `SER-${s.id}`,
          name: s.nome || 'Serviço',
          detail: s.descricao || 'Serviço cadastrado',
          category: s.categoria || 'Geral',
          status: s.ativo === false ? 'Inativo' : 'Ativo',
          value: s.valor
            ? Number(s.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
            : 'R$ 0,00',
          customer: '—',
          date: s.prazo || '2 dias úteis',
        }));
        this.cdr.detectChanges();
      },
      error: () => {
        this.cdr.detectChanges();
      },
    });
  }

  protected get ordensEmAndamentoCount(): number {
    return this.records.orders.filter(
      (o) => !o.status.toLocaleLowerCase('pt-BR').includes('entreg') &&
             !o.status.toLocaleLowerCase('pt-BR').includes('cancel'),
    ).length;
  }

  protected get aguardandoAprovacaoCount(): number {
    return this.records.orders.filter(
      (o) => o.status.toLocaleLowerCase('pt-BR').includes('aprova') ||
             o.status.toLocaleLowerCase('pt-BR').includes('pendent'),
    ).length;
  }

  protected get prontasParaRetiradaCount(): number {
    return this.records.orders.filter(
      (o) => o.status.toLocaleLowerCase('pt-BR').includes('pront'),
    ).length;
  }

  protected get receitaMesFormatada(): string {
    const total = this.records.orders.reduce((acc, item) => {
      const num = Number(item.value.replace(/[^\d,-]/g, '').replace(',', '.'));
      return acc + (Number.isFinite(num) ? num : 0);
    }, 0);
    return total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

}
