import { CriarAparelhoDTO } from './dto/criar-aparelho.dto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Aparelho } from './entities/aparelhos.entity';
import { Marca } from './entities/marca.entity';
import { Modelo } from './entities/modelo.entity';
import { Cliente } from 'src/usuarios/entities/cliente.entity';
import { Tipo_aparelho } from './entities/tipo_aparelho.entity';
import { Repository } from 'typeorm';
import { AtualizarAparelhoDTO } from './dto/update-aparelho.dto';
import { OrdemServico } from 'src/ordem_servico/entities/ordem_servico.entity';

@Injectable()
export class AparelhosService {
    constructor(
        @InjectRepository(Aparelho)
        private readonly aparelhoRepository: Repository<Aparelho>,

        @InjectRepository(OrdemServico)
        private readonly ordemServicoRepository: Repository<OrdemServico>
    ) {}

    listar() {
        return this.aparelhoRepository.find({ order: { id_aparelho: 'ASC' } });
    }

    async buscarPorId(id_aparelho: number) {
        const aparelho = await this.aparelhoRepository.findOneBy({ id_aparelho })

        if (!aparelho) {
            throw new NotFoundException('Apaprelho não encontrado');
        }
        return aparelho;
    }

    criarAparelho(dto: CriarAparelhoDTO) {
        return this.aparelhoRepository.manager.transaction(async (manager) =>{

            const cliente = await manager.findOneBy(Cliente, {
                id: dto.id_cliente
            });

            const tipo = await manager.findOneBy(Tipo_aparelho, {
                id_tipo: dto.id_tipo
            });

            const marca = await manager.findOneBy(Marca, {
                id_marca: dto.id_marca
            });

            const modelo = await manager.findOne(Modelo, {
               where: { id_modelo: dto.id_modelo },
               relations: ['marcas', 'tipo_aparelho']
            });

            if (!cliente || !tipo || !marca || !modelo) {
                throw new NotFoundException('Não há registros registros relacionados encontrados');
            }

            if ( modelo.marcas?.id_marca !== marca.id_marca) {
                throw new BadRequestException(' O modelo não pertence a marca selecionada');
            }

            if (modelo.tipo_aparelho?.id_tipo !== tipo.id_tipo) {
                throw new BadRequestException('O modelo não pertence ao tipo selecionado')
            }

            const aparelho = manager.create(Aparelho, {
                nome: dto.nome,
                cliente: cliente,
                tipo_aparelhos: tipo,
                marcas: marca,
                modelos: modelo,
                descricao: dto.descricao

            });
            return manager.save(Aparelho, aparelho)

        });
            
        }

    async atualizarParcial( id: number, dados: AtualizarAparelhoDTO) {
        const aparelho = await this.aparelhoRepository.findOne({
            where: {id_aparelho: id },
        });

        if (!aparelho) {
            throw new NotFoundException("Aparelho não encontrado");
        }

        Object.assign(aparelho, dados);

        return await this.aparelhoRepository.save(aparelho);

    }

    async remover(id: number) {
        const aparelho =  await this.aparelhoRepository.findOne({
            where: { id_aparelho: id },
        });

        if(!aparelho) {
            throw new NotFoundException('Aparelho não encontrado');
        }

        const ordemServico = await this.ordemServicoRepository.findOne({
            where: { aparelhos: { id_aparelho: id } },
        });

        if (ordemServico) {
            throw new BadRequestException('Não é possivel excluir aparelho vinculado a uma ordem de serviço')
        }

        await this.aparelhoRepository.remove(aparelho);

        return { message: 'Aparelho excluido com sucesso',
            
        };

        
    }
}
