import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, JoinColumn, OneToOne, OneToMany } from "typeorm";
import { Usuario } from "./usuarios.entity";
import { Aparelho } from '../../aparelhos/entities/aparelhos.entity';
import { OrdemServico } from '../../ordem_servico/entities/ordem_servico.entity';
@Entity('cliente')
export class Cliente {
    @PrimaryGeneratedColumn({ name: 'id_cliente' })
    id!: number;

    @OneToOne(() => Usuario, usuario => usuario.clientes)
    @JoinColumn({ name: 'id_usuario' })
    usuario!: Usuario;

    @Column({ name: 'nome', length: 150 })
    nome!: string;

    @Column({ name: 'cpf', length: 14, unique: true })
    cpf!: string;

    @Column({ name: 'endereco', length: 255 })
    endereco!: string;

    @Column({ name: 'telefone', length: 20 })
    telefone!: string;

    @CreateDateColumn({ name: 'data_cadastro', type: 'timestamptz' })
    data_cadastro!: Date;

    @OneToMany(() => Aparelho, (aparelho: Aparelho) => aparelho.cliente)
    aparelhos!: Aparelho[];

    @OneToMany(() => OrdemServico, ordem_servico => ordem_servico.clientes)
    ordens_servico!: OrdemServico[];
}