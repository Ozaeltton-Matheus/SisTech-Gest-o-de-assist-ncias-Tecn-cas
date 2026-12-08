
import {
    Column,
    Entity,
    JoinColumn,
    ManyToOne,
    OneToMany,
    PrimaryGeneratedColumn,
} from 'typeorm';

import { Cliente } from '../../usuarios/entities/cliente.entity';
import { Funcionario } from '../../usuarios/entities/funcionario.entity';
import { Aparelho } from '../../aparelhos/entities/aparelhos.entity';

import { Agendamento } from './agendamento.entity';
import { Diagnostico } from './diagnostico.entity';
import { Orcamento } from './orcamento.entity';
import { AcaoReparo } from './acao_reparo.entity';
import { HistoricoStatusOS } from './historico_status_os.entity';
import { OS_Servico } from './os_servico.entity';
import { Pagamento } from './pagamento.entity';

@Entity('ordem_servico')
export class OrdemServico {
    @PrimaryGeneratedColumn({ name: 'id_os' })
    id_os!: number;

    @ManyToOne(() => Cliente, cliente => cliente.ordens_servico, {
        nullable: false,
    })
    @JoinColumn({ name: 'id_cliente' })
    clientes!: Cliente;

    @ManyToOne(() => Aparelho, aparelho => aparelho.ordens_servico, {
        nullable: false,
    })
    @JoinColumn({ name: 'id_aparelho' })
    aparelhos!: Aparelho;

    @ManyToOne(() => Funcionario, funcionario => funcionario.ordens_servico, {
        nullable: true,
    })
    @JoinColumn({ name: 'id_funcionario' })
    funcionarios!: Funcionario | null;

    @Column({
        name: 'data_abertura',
        type: 'date',
        default: () => 'CURRENT_DATE',
    })
    data_abertura!: string;

    @Column({
        name: 'defeito_relatado',
        type: 'text',
    })
    defeito_relatado!: string;

    @Column({
        name: 'observacoes',
        type: 'text',
        nullable: true,
    })
    observacoes!: string | null;

    @Column({
        name: 'status_atual',
        type: 'varchar',
        length: 30,
        default: 'RECEBIDO',
    })
    status_atual!: string;

    @Column({
        name: 'data_finalizacao',
        type: 'date',
        nullable: true,
    })
    data_finalizacao!: string | null;

    @Column({
        name: 'valor_total',
        type: 'decimal',
        precision: 10,
        scale: 2,
        default: 0.00,
    })
    valor_total!: string;

    @OneToMany(() => HistoricoStatusOS, historico => historico.ordens_servico)
    historico_status_os!: HistoricoStatusOS[];

    @OneToMany(() => OS_Servico, os_servico => os_servico.ordens_servico)
    os_servicos!: OS_Servico[];

    @OneToMany(() => Agendamento, agendamento => agendamento.ordensServico)
    agendamento!: Agendamento[];

    @OneToMany(() => Pagamento, pagamento => pagamento.ordensServico)
    pagamentos!: Pagamento[];

    @OneToMany(() => AcaoReparo, acao => acao.ordensServico)
    acoes_reparo!: AcaoReparo[];

    @OneToMany(() => Diagnostico, diagnostico => diagnostico.ordensServico)
    diagnosticos!: Diagnostico[];

    @OneToMany(() => Orcamento, orcamento => orcamento.ordens_servico)
    orcamentos!: Orcamento[];
}
