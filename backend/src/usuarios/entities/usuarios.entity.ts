import {
  Column,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { Cliente } from './cliente.entity';
import { Funcionario } from './funcionario.entity';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn({ name: 'id_usuario' })
  id!: number;

  @Column({ name: 'email', type: 'varchar', length: 150, unique: true })
  email!: string;

  @Column({ name: 'senha', type: 'varchar', length: 255 })
  senha!: string;

  @Column({ name: 'tipo_usuario', type: 'varchar', length: 50 })
  tipo_usuario!: string;

  @Column({ name: 'ativo', type: 'boolean', default: true })
  ativo!: boolean;

  @OneToOne(() => Cliente, cliente => cliente.usuario)
  clientes!: Cliente;

  @OneToOne(() => Funcionario, funcionario => funcionario.usuario)
  funcionarios!: Funcionario;
}