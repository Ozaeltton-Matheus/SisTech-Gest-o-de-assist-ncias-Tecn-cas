import {
    Column,
    Entity,
    PrimaryGeneratedColumn,
} from 'typeorm';
import { StatusOS } from './status-os.enum';

@Entity('ordem_servico')
export class OrdemServico {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 255 })
    cliente!: string;

    @Column({ type: 'varchar', length: 255 })
    equipamento!: string;

    @Column({ type: 'text' })
    defeitoRelatado!: string;

    @Column({ type: 'text', nullable: true })
    diagnostico?: string;

    @Column({ type: 'text', nullable: true })
    servico?: string;

    @Column({ type: 'double precision', nullable: true })
    valorMaoDeObra?: number;

    @Column({ type: 'double precision', nullable: true })
    valorPecas?: number;

    @Column({ type: 'varchar', length: 30, default: StatusOS.RECEBIDO })
    status!: StatusOS;

    @Column({ type: 'text', array: true, default: () => "'{}'" })
    acoesReparo!: string[];

    @Column({ type: 'timestamptz' })
    criadaEm!: Date;

    @Column({ type: 'timestamptz' })
    atualizadaEm!: Date;
}
