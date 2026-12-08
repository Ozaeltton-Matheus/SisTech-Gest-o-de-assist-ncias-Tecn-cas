import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { OrdemServico } from './entities/ordem_servico.entity';
import { Diagnostico } from './entities/diagnostico.entity';
import { Orcamento } from './entities/orcamento.entity';
import { AcaoReparo } from './entities/acao_reparo.entity';
import { HistoricoStatusOS } from './entities/historico_status_os.entity';

import { Cliente } from '../usuarios/entities/cliente.entity';
import { Funcionario } from '../usuarios/entities/funcionario.entity';
import { Usuario } from '../usuarios/entities/usuarios.entity';
import { Aparelho } from '../aparelhos/entities/aparelhos.entity';

import { CriarOrdemServicoDto } from './dto/criar-ordem-servico.dto';
import { RegistrarDiagnosticoDto } from './dto/registrar-diagnostico.dto';
import { CriarOrcamentoDto } from './dto/criar-orcamento.dto';
import { RegistrarAcaoReparoDto } from './dto/registrar-acao-reparo.dto';
import { AtualizarStatusDto } from './dto/atualizar-status.dto';
import { FinalizarOrdemServicoDto } from './dto/finalizar-ordem-servico.dto';
import { StatusOS } from '../ordem_servico/enums/status-os.enum';

@Injectable()
export class OrdemServicoService {
  constructor(private readonly dataSource: DataSource) {}

  private async buscarFuncionario(
    manager: EntityManager,
    idUsuario: number,
    obrigatorio = true,
  ): Promise<Funcionario | null> {
    const funcionario = await manager.getRepository(Funcionario).findOne({
      where: { usuario: { id: idUsuario } },
      relations: { usuario: true },
    });

    if (funcionario && funcionario.ativo) return funcionario;

    if (obrigatorio) {
      throw new ForbiddenException(
        'Usuário não possui vínculo ativo com um funcionário.',
      );
    }

    return null;
  }

  private async buscarOS(
    manager: EntityManager,
    id: number,
  ): Promise<OrdemServico> {
    const os = await manager.getRepository(OrdemServico).findOne({
      where: { id_os: id },
    });

    if (!os) throw new NotFoundException('Ordem de serviço não encontrada.');

    return os;
  }

  async criar(dto: CriarOrdemServicoDto, idUsuario: number) {
    return this.dataSource.transaction(async (manager) => {
      const cliente = await manager.getRepository(Cliente).findOneBy({
        id: dto.id_cliente,
      });

      if (!cliente) throw new NotFoundException('Cliente não encontrado.');

      const aparelho = await manager.getRepository(Aparelho).findOne({
        where: { id_aparelho: dto.id_aparelho },
        relations: { cliente: true },
      });

      if (!aparelho) throw new NotFoundException('Aparelho não encontrado.');

      if (aparelho.cliente.id !== cliente.id) {
        throw new BadRequestException(
          'O aparelho informado não pertence ao cliente.',
        );
      }

      const funcionario = await this.buscarFuncionario(
        manager,
        idUsuario,
        false,
      );

      const osRepo = manager.getRepository(OrdemServico);

      const os = await osRepo.save(
        osRepo.create({
          clientes: cliente,
          aparelhos: aparelho,
          funcionarios: funcionario,
          defeito_relatado: dto.defeito_relatado,
          observacoes: dto.observacoes ?? null,
          status_atual: StatusOS.RECEBIDO,
          valor_total: '0.00',
        }),
      );

      await manager.getRepository(HistoricoStatusOS).save({
        ordens_servico: os,
        funcionarios: funcionario,
        status: StatusOS.RECEBIDO,
        observacao: 'Ordem de serviço criada.',
      });

      return os;
    });
  }

  async listar(status?: StatusOS) {
    return this.dataSource.getRepository(OrdemServico).find({
      where: status ? { status_atual: status } : {},
      relations: {
        clientes: true,
        aparelhos: true,
        funcionarios: true,
        diagnosticos: true,
        orcamentos: true,
        acoes_reparo: true,
        historico_status_os: true,
      },
      order: { id_os: 'DESC' },
    });
  }

  async consultar(id: number) {
    const os = await this.dataSource.getRepository(OrdemServico).findOne({
      where: { id_os: id },
      relations: {
        clientes: true,
        aparelhos: true,
        funcionarios: true,
        diagnosticos: true,
        orcamentos: true,
        acoes_reparo: true,
        historico_status_os: true,
      },
    });

    if (!os) throw new NotFoundException('Ordem de serviço não encontrada.');

    return os;
  }

  async registrarDiagnostico(
    id: number,
    dto: RegistrarDiagnosticoDto,
    idUsuario: number,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const os = await this.buscarOS(manager, id);
      const funcionario = await this.buscarFuncionario(manager, idUsuario);

      return manager.getRepository(Diagnostico).save({
        ordensServico: os,
        funcionarios: funcionario!,
        descricao: dto.descricao,
        observacoes: dto.observacoes ?? null,
      });
    });
  }

  async gerarOrcamento(id: number, dto: CriarOrcamentoDto) {
    return this.dataSource.transaction(async (manager) => {
      const os = await this.buscarOS(manager, id);

      const maoObra = Math.round(dto.valor_mao_obra * 100);
      const pecas = Math.round(dto.valor_pecas * 100);
      const total = maoObra + pecas;

      if (total > 9999999999) {
        throw new BadRequestException('Valor total acima do limite permitido.');
      }

      const orcamento = await manager.getRepository(Orcamento).save({
        ordens_servico: os,
        valorMaoObra: (maoObra / 100).toFixed(2),
        valorPecas: (pecas / 100).toFixed(2),
        valorTotal: (total / 100).toFixed(2),
        validade: dto.validade ?? null,
        status: 'PENDENTE',
      });

      os.valor_total = (total / 100).toFixed(2);
      await manager.getRepository(OrdemServico).save(os);

      return orcamento;
    });
  }

  async registrarAcao(
    id: number,
    dto: RegistrarAcaoReparoDto,
    idUsuario: number,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const os = await this.buscarOS(manager, id);
      const funcionario = await this.buscarFuncionario(manager, idUsuario);

      return manager.getRepository(AcaoReparo).save({
        ordensServico: os,
        funcionarios: funcionario!,
        descricao: dto.descricao,
        observacoes: dto.observacoes ?? null,
      });
    });
  }

  async atualizarStatus(
    id: number,
    dto: AtualizarStatusDto,
    idUsuario: number,
  ) {
    if (dto.status === StatusOS.ENTREGUE) {
      throw new BadRequestException(
        'Use a rota de finalização para concluir a ordem.',
      );
    }

    return this.dataSource.transaction(async (manager) => {
      const os = await this.buscarOS(manager, id);
      const funcionario = await this.buscarFuncionario(
        manager,
        idUsuario,
        false,
      );

      if (os.status_atual === StatusOS.ENTREGUE) {
        throw new BadRequestException('Esta ordem já foi finalizada.');
      }

      os.status_atual = dto.status;
      await manager.getRepository(OrdemServico).save(os);

      await manager.getRepository(HistoricoStatusOS).save({
        ordens_servico: os,
        funcionarios: funcionario,
        status: dto.status,
        observacao: dto.observacao ?? null,
      });

      return os;
    });
  }

  async finalizar(
    id: number,
    dto: FinalizarOrdemServicoDto,
    idUsuario: number,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const os = await this.buscarOS(manager, id);

      if (os.status_atual === StatusOS.ENTREGUE || os.data_finalizacao) {
        throw new BadRequestException('Esta ordem já foi finalizada.');
      }

      const funcionario = await this.buscarFuncionario(
        manager,
        idUsuario,
        false,
      );

      await manager.query(
        `UPDATE ordem_servico
         SET status_atual = $1, data_finalizacao = CURRENT_DATE
         WHERE id_os = $2`,
        [StatusOS.ENTREGUE, id],
      );

      await manager.getRepository(HistoricoStatusOS).save({
        ordens_servico: os,
        funcionarios: funcionario,
        status: StatusOS.ENTREGUE,
        observacao: dto.observacao ?? 'Ordem de serviço finalizada.',
      });

      return this.buscarOS(manager, id);
    });
  }
}