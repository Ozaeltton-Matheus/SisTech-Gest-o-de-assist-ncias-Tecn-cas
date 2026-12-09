
import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Aparelho } from './entities/aparelhos.entity';
import { Marca } from './entities/marca.entity';
import { Modelo } from './entities/modelo.entity';
import { Tipo_aparelho } from './entities/tipo_aparelho.entity';

import { Cliente } from '../usuarios/entities/cliente.entity';
import { OrdemServico } from '../ordem_servico/entities/ordem_servico.entity';

import { CriarAparelhoDTO } from './dto/criar-aparelho.dto';
import { AtualizarAparelhoDTO } from './dto/update-aparelho.dto';

@Injectable()
export class AparelhosService {
    constructor(
        @InjectRepository(Aparelho)
        private readonly aparelhoRepository: Repository<Aparelho>,

        @InjectRepository(OrdemServico)
        private readonly ordemServicoRepository: Repository<OrdemServico>,
    ) { }




    async listarClientes() {
        return this.aparelhoRepository.manager.find(Cliente, {
            order: { nome: 'ASC' },
        });
    }

    async listarMarcas() {
        return this.aparelhoRepository.manager.find(Marca, {
            order: { nome: 'ASC' },
        });
    }

    async listarTipos() {
        return this.aparelhoRepository.manager.find(Tipo_aparelho, {
            order: { nome: 'ASC' },
        });
    }

    async listarModelos() {
        return this.aparelhoRepository.manager.find(Modelo, {
            relations: ['marcas', 'tipo_aparelho'],
            order: { nome: 'ASC' },
        });
    }


    listar() {
        return this.aparelhoRepository.find({
            relations: ['cliente', 'tipo_aparelhos', 'marcas', 'modelos'],
            order: { id_aparelho: 'ASC' },
        });
    }

    async buscarPorId(id_aparelho: number) {
        const aparelho = await this.aparelhoRepository.findOne({
            where: { id_aparelho },
            relations: ['cliente', 'tipo_aparelhos', 'marcas', 'modelos'],
        });

        if (!aparelho) {
            throw new NotFoundException('Aparelho não encontrado');
        }

        return aparelho;
    }

    async criarAparelho(dto: CriarAparelhoDTO) {
        return this.aparelhoRepository.manager.transaction(async (manager) => {
            const cliente = await manager.findOneBy(Cliente, {
                id: dto.id_cliente,
            });

            const tipo = await manager.findOneBy(Tipo_aparelho, {
                id_tipo: dto.id_tipo,
            });

            const marca = await manager.findOneBy(Marca, {
                id_marca: dto.id_marca,
            });

            const modelo = await manager.findOne(Modelo, {
                where: { id_modelo: dto.id_modelo },
                relations: ['marcas', 'tipo_aparelho'],
            });

            if (!cliente) {
                throw new NotFoundException('Cliente não encontrado');
            }

            if (!tipo) {
                throw new NotFoundException('Tipo de aparelho não encontrado');
            }

            if (!marca) {
                throw new NotFoundException('Marca não encontrada');
            }

            if (!modelo) {
                throw new NotFoundException('Modelo não encontrado');
            }

            if (modelo.marcas?.id_marca !== marca.id_marca) {
                throw new BadRequestException(
                    'O modelo não pertence à marca selecionada',
                );
            }

            if (modelo.tipo_aparelho?.id_tipo !== tipo.id_tipo) {
                throw new BadRequestException(
                    'O modelo não pertence ao tipo selecionado',
                );
            }

            const aparelho = manager.create(Aparelho, {
                cliente,
                tipo_aparelhos: tipo,
                marcas: marca,
                modelos: modelo,
                descricao: dto.descricao,
            });

            return manager.save(Aparelho, aparelho);
        });
    }

    async atualizarParcial(id: number, dados: AtualizarAparelhoDTO) {
        const aparelho = await this.aparelhoRepository.findOne({
            where: { id_aparelho: id },
        });

        if (!aparelho) {
            throw new NotFoundException('Aparelho não encontrado');
        }

        Object.assign(aparelho, dados);

        return this.aparelhoRepository.save(aparelho);
    }

    async remover(id: number) {
        const aparelho = await this.aparelhoRepository.findOne({
            where: { id_aparelho: id },
        });

        if (!aparelho) {
            throw new NotFoundException('Aparelho não encontrado');
        }

        const ordemServico = await this.ordemServicoRepository.findOne({
            where: { aparelhos: { id_aparelho: id } },
        });

        if (ordemServico) {
            throw new BadRequestException(
                'Não é possível excluir aparelho vinculado a uma ordem de serviço',
            );
        }

        await this.aparelhoRepository.remove(aparelho);

        return {
            message: 'Aparelho excluído com sucesso',
        };
    }
}
