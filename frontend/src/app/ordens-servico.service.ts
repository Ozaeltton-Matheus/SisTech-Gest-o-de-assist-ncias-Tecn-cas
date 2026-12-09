
import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { apiUrl } from './api-url';

export interface OrdemServico {
  id_os: number;
  clientes?: { id: number; nome?: string; usuario?: { email?: string } };
  aparelhos?: { id_aparelho: number; descricao?: string };
  funcionarios?: { id: number; nome?: string; cargo?: string };
  defeito_relatado?: string;
  observacoes?: string;
  status_atual: string;
  valor_total?: string;
  diagnosticos?: any[];
  orcamentos?: any[];
  acoes_reparo?: any[];
  historico_status_os?: any[];
  data_abertura?: string;
  data_atualizacao?: string;
}

export interface CriarOrdemServico {
  id_cliente: number;
  id_aparelho: number;
  defeito_relatado: string;
  observacoes?: string;
}

@Injectable({
  providedIn: 'root',
})
export class OrdensServicoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = apiUrl('/ordens-servico');

  private headers() {
    const token = localStorage.getItem('sistech-token');
    return { Authorization: `Bearer ${token}` };
  }

  listar(): Observable<OrdemServico[]> {
    return this.http.get<OrdemServico[]>(this.apiUrl, { headers: this.headers() });
  }

  criar(dados: CriarOrdemServico): Observable<OrdemServico> {
    return this.http.post<OrdemServico>(this.apiUrl, dados, { headers: this.headers() });
  }

  remover(id: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.headers() });
  }

  atualizarStatus(id: number, status: string): Observable<OrdemServico> {
    return this.http.patch<OrdemServico>(
      `${this.apiUrl}/${id}/status`,
      { status },
      { headers: this.headers() },
    );
  }
}
