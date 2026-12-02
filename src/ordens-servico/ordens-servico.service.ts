import {
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { OrdemServico } from "./entities/ordem-servico.entity";
import { CriarOrdemServicoDto } from "./dto/criar-ordem-servico.dto";
import { RegistrarDiagnosticoDto } from "./dto/registrar-diagnostico.dto";
import { GerarOrcamentoDto } from "./dto/gerar-orcamento.dto";
import { StatusOS } from "./entities/status-os.enum";

@Injectable()
export class OrdensServicoService {
    constructor(
        @InjectRepository(OrdemServico)
        private readonly ordemServicoRepository: Repository<OrdemServico>,
    ) {}

    private async buscarPorId(id: number): Promise<OrdemServico> {
        const ordemServico = await this.ordemServicoRepository.findOneBy({ id });
        if (!ordemServico) {
            throw new NotFoundException(`Ordem de serviço com ID ${id} não encontrada.`);
        }
        return ordemServico;
    }

    async criar(dto: CriarOrdemServicoDto): Promise<OrdemServico> {
        const agora = new Date();

        return this.ordemServicoRepository.manager.transaction(async manager => {
            return manager.save(OrdemServico, {
                cliente: dto.cliente,
                equipamento: dto.equipamento,
                defeitoRelatado: dto.defeitoRelatado,
                acoesReparo: [],
                criadaEm: agora,
                atualizadaEm: agora,
                status: StatusOS.RECEBIDO,
            });
        });
    }

    async listar(status?: StatusOS): Promise<OrdemServico[]> {
        if (status && !Object.values(StatusOS).includes(status)) {
            throw new BadRequestException('Status inválido');
        }
        return this.ordemServicoRepository.find({
            where: status ? { status } : {},
            order: { id: 'ASC' },
        });
    }

    async consultar(id: number): Promise<OrdemServico> {
        return this.buscarPorId(id);
    }

    async registrarDiagnostico(
        id: number,
        dto: RegistrarDiagnosticoDto,
    ): Promise<OrdemServico> {
        const ordem = await this.buscarPorId(id);
        if (ordem.status !== StatusOS.RECEBIDO && ordem.status !== StatusOS.EM_ANALISE) {
            throw new BadRequestException('O diagnóstico só pode ser registrado durante a análise');
        }
        ordem.diagnostico = dto.diagnostico;
        ordem.status = StatusOS.EM_ANALISE;
        ordem.atualizadaEm = new Date();
        return this.ordemServicoRepository.save(ordem);
    }

    async gerarOrcamento(id: number, dto: GerarOrcamentoDto) {
        const ordem = await this.buscarPorId(id);
        if (!ordem.diagnostico) {
            throw new BadRequestException('O orçamento só pode ser gerado após o diagnóstico');
        }

        const desconto = dto.valorDesconto ?? 0;
        const subtotal = dto.valorMaoDeObra + dto.valorPecas;

        if (desconto > subtotal) {
            throw new BadRequestException('O valor do desconto não pode ser maior que o subtotal');
        }
        ordem.valorMaoDeObra = dto.valorMaoDeObra;
        ordem.valorPecas = dto.valorPecas;
        ordem.atualizadaEm = new Date();

        const ordemSalva = await this.ordemServicoRepository.save(ordem);
        return {
            ordem: ordemSalva,
            subtotal,
            desconto,
            total: subtotal - desconto,
        };
    }

    async registrarAcao(id: number, descricao: string): Promise<OrdemServico> {
        const ordem = await this.buscarPorId(id);

        if (
            ordem.status !== StatusOS.EM_REPARO &&
            ordem.status !== StatusOS.AGUARDANDO_PECA
        ) {
            throw new BadRequestException(
                'Ações de reparo exigem uma OS em reparo ou aguardando peça',
            );
        }

        ordem.acoesReparo.push(descricao);
        ordem.atualizadaEm = new Date();

        return this.ordemServicoRepository.save(ordem);
    }

    async atualizarStatus(
        id: number,
        novoStatus: StatusOS,
    ): Promise<OrdemServico> {
        const ordem = await this.buscarPorId(id);

        const transicoes: Record<StatusOS, StatusOS[]> = {
            [StatusOS.RECEBIDO]: [StatusOS.EM_ANALISE],
            [StatusOS.EM_ANALISE]: [StatusOS.EM_REPARO],
            [StatusOS.EM_REPARO]: [
                StatusOS.AGUARDANDO_PECA,
                StatusOS.PRONTO,
            ],
            [StatusOS.AGUARDANDO_PECA]: [StatusOS.EM_REPARO],
            [StatusOS.PRONTO]: [StatusOS.ENTREGUE],
            [StatusOS.ENTREGUE]: [],
        };

        if (!Object.values(StatusOS).includes(novoStatus)) {
            throw new BadRequestException('Status inválido');
        }

        if (!transicoes[ordem.status].includes(novoStatus)) {
            throw new BadRequestException(
                `Não é permitido mudar de "${ordem.status}" para "${novoStatus}"`,
            );
        }

        if (
            novoStatus === StatusOS.EM_REPARO &&
            (!ordem.diagnostico ||
                ordem.valorMaoDeObra === undefined ||
                ordem.valorPecas === undefined)
        ) {
            throw new BadRequestException(
                'Registre o diagnóstico e o orçamento antes do reparo',
            );
        }

        if (
            novoStatus === StatusOS.PRONTO &&
            ordem.acoesReparo.length === 0
        ) {
            throw new BadRequestException(
                'Registre ao menos uma ação de reparo antes de concluir',
            );
        }

        ordem.status = novoStatus;
        ordem.atualizadaEm = new Date();
        return this.ordemServicoRepository.save(ordem);
    }

    async finalizar(id: number): Promise<OrdemServico> {
        const ordem = await this.buscarPorId(id);

        if (ordem.status !== StatusOS.EM_REPARO) {
            throw new BadRequestException(
                'A OS só pode ser finalizada quando estiver em reparo',
            );
        }

        ordem.status = StatusOS.PRONTO;
        ordem.atualizadaEm = new Date();
        return this.ordemServicoRepository.save(ordem);
    }
}
