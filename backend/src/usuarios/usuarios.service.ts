
import * as bcrypt from 'bcrypt';

import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CriarUsuarioDTO } from './dtos/criar-usuario.dto';
import { AtualizarUsuarioDTO } from './dtos/atualizar-usuario.dto';

import { Usuario } from './entities/usuarios.entity';
import { Cliente } from './entities/cliente.entity';
import { Funcionario } from './entities/funcionario.entity';

import { UsuarioPublico } from './interfaces/usuario-publico.interface';

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly repository: Repository<Usuario>,

    @InjectRepository(Cliente)
    private readonly clienteRepository: Repository<Cliente>,

    @InjectRepository(Funcionario)
    private readonly funcionarioRepository: Repository<Funcionario>,
  ) {}

  private async buscarEntidadePorId(id: number): Promise<Usuario> {
    const usuario = await this.repository.findOne({
      where: { id },
      relations: ['clientes', 'funcionarios'],
    });

    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado');
    }

    return usuario;
  }

  listar() {
    return this.repository.find({
      relations: ['clientes', 'funcionarios'],
      order: { id: 'ASC' },
    }).then(usuarios =>
      usuarios.map(usuario => ({
        ...this.toPublicUser(usuario),
        clientes: usuario.clientes,
        funcionarios: usuario.funcionarios,
      })),
    );
  }

  async buscarPorId(id: number) {
    const usuario = await this.buscarEntidadePorId(id);

    return {
      ...this.toPublicUser(usuario),
      clientes: usuario.clientes,
      funcionarios: usuario.funcionarios,
    };
  }

  buscarPorEmail(email: string) {
    return this.repository.findOneBy({ email });
  }

  async findById(id: number): Promise<UsuarioPublico | null> {
    const usuario = await this.repository.findOneBy({ id });

    return usuario ? this.toPublicUser(usuario) : null;
  }

  toPublicUser(usuario: Usuario): UsuarioPublico {
    return {
      id_usuario: usuario.id,
      email: usuario.email,
      tipo_usuario: usuario.tipo_usuario,
      ativo: usuario.ativo ?? true,
    };
  }

  async criarUsuario(dto: CriarUsuarioDTO) {
    const senhaCriptografada = await bcrypt.hash(dto.senha, 10);

    return this.repository.manager.transaction(async manager => {
      const usuario = manager.create(Usuario, {
        email: dto.email,
        senha: senhaCriptografada,
        tipo_usuario: dto.tipo_usuario,
      });

      const usuarioSalvo = await manager.save(Usuario, usuario);

      if (dto.tipo_usuario === 'Cliente') {
        const cliente = manager.create(Cliente, {
          nome: dto.nome,
          cpf: dto.cpf,
          telefone: dto.telefone,
          endereco: dto.endereco!,
          usuario: usuarioSalvo,
        });

        await manager.save(Cliente, cliente);
      }

      if (dto.tipo_usuario === 'Funcionario') {
        const funcionario = manager.create(Funcionario, {
          nome: dto.nome,
          cpf: dto.cpf,
          telefone: dto.telefone,
          cargo: dto.cargo!,
          usuario: usuarioSalvo,
        });

        await manager.save(Funcionario, funcionario);
      }

      return this.toPublicUser(usuarioSalvo);
    });
  }

  async atualizar(id: number, dto: AtualizarUsuarioDTO) {
    return this.repository.manager.transaction(async manager => {
      const usuario = await manager.findOne(Usuario, {
        where: { id },
        relations: ['clientes', 'funcionarios'],
      });

      if (!usuario) {
        throw new NotFoundException('Usuário não encontrado');
      }

      if (dto.email !== undefined) {
        usuario.email = dto.email;
      }

      if (dto.tipo_usuario !== undefined) {
        usuario.tipo_usuario = dto.tipo_usuario;
      }

      if (dto.ativo !== undefined) {
        usuario.ativo = dto.ativo;
      }

      if (dto.senha?.trim()) {
        usuario.senha = await bcrypt.hash(dto.senha, 10);
      }

      await manager.save(Usuario, usuario);

      if (usuario.clientes) {
        const cliente = usuario.clientes;

        if (dto.nome !== undefined) cliente.nome = dto.nome;
        if (dto.cpf !== undefined) cliente.cpf = dto.cpf;
        if (dto.telefone !== undefined) cliente.telefone = dto.telefone;
        if (dto.endereco !== undefined) cliente.endereco = dto.endereco;

        await manager.save(Cliente, cliente);
      }

      if (usuario.funcionarios) {
        const funcionario = usuario.funcionarios;

        if (dto.nome !== undefined) funcionario.nome = dto.nome;
        if (dto.cpf !== undefined) funcionario.cpf = dto.cpf;
        if (dto.telefone !== undefined) funcionario.telefone = dto.telefone;
        if (dto.cargo !== undefined) funcionario.cargo = dto.cargo;

        await manager.save(Funcionario, funcionario);
      }

      return {
        ...this.toPublicUser(usuario),
        clientes: usuario.clientes,
        funcionarios: usuario.funcionarios,
      };
    });
  }

  async remover(id: number) {
    return this.repository.manager.transaction(async manager => {
      const usuario = await manager.findOne(Usuario, {
        where: { id },
      });

      if (!usuario) {
        throw new NotFoundException('Usuário não encontrado');
      }

      await manager.delete(Cliente, {
        usuario: { id },
      });

      await manager.delete(Funcionario, {
        usuario: { id },
      });

      await manager.delete(Usuario, { id });

      return {
        deleted: true,
        id,
      };
    });
  }
}
