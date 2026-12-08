
import {
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn
} from "typeorm";

import { Cliente } from '../../usuarios/entities/cliente.entity';
import { OrdemServico } from '../../ordem_servico/entities/ordem_servico.entity';
import { Tipo_aparelho } from "./tipo_aparelho.entity";
import { Marca } from "./marca.entity";
import { Modelo } from "./modelo.entity";

@Entity('aparelho')
export class Aparelho {
    @PrimaryGeneratedColumn({ name: 'id_aparelho' })
    id_aparelho!: number;

    @ManyToOne(
        () => Cliente,
        cliente => cliente.aparelhos,
        { nullable: false }
    )
    @JoinColumn({ name: 'id_cliente' })
    cliente!: Cliente;

    @ManyToOne(
        () => Tipo_aparelho,
        tipo_aparelho => tipo_aparelho.aparelhos,
        { nullable: false }
    )
    @JoinColumn({ name: 'id_tipo' })
    tipo_aparelhos!: Tipo_aparelho;

    @ManyToOne(
        () => Marca,
        marca => marca.aparelhos,
        { nullable: false }
    )
    @JoinColumn({ name: 'id_marca' })
    marcas!: Marca;

    @ManyToOne(
        () => Modelo,
        modelo => modelo.aparelhos,
        { nullable: true }
    )
    @JoinColumn({ name: 'id_modelo' })
    modelos!: Modelo | null;

    @Column({ name: 'descricao', type: 'text' })
    descricao!: string;

    @Column({
        name: 'data_cadastro',
        type: 'timestamptz',
        default: () => 'CURRENT_TIMESTAMP'
    })
    data_cadastro!: Date;

    @OneToMany(
        () => OrdemServico,
        ordem_servico => ordem_servico.aparelhos
    )
    ordens_servico!: OrdemServico[];
}
