import { UsuariosService } from './../usuarios/usuarios.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsuarioPublico } from '../usuarios/interfaces/usuario-publico.interface';

@Injectable()
export class AuthService {
    constructor(
        private readonly usuariosService: UsuariosService,
        private readonly jwtService: JwtService,
    ) {}

    async validarUsuario(email: string, senha: string,) {
        const usuario = await this.usuariosService.buscarPorEmail(email);

        if (!usuario || !usuario.ativo) {
            return null;
        }

        const SenhaValida = await bcrypt.compare(senha, usuario.senha);
        if(!SenhaValida){
            return null;
        }

        const { senha: _senha, ...principal } = usuario;
        return principal;
        
        }
        async validateUser(email: string, senha: string): Promise<UsuarioPublico> {
            const usuario = await this.validarUsuario(email, senha);
            if (!usuario || usuario.id === undefined) {
                throw new UnauthorizedException('Credenciais inválidas');
            }

            return {
                id_usuario: usuario.id,
                email: usuario.email,
                tipo_usuario: usuario.tipo_usuario,
                ativo: usuario.ativo ?? true,
            };
        }

        async login(usuario: any){
            const payload = {
                sub: usuario?.id,
                email: usuario?.email,
                tipo_usuario: usuario?.tipo_usuario,
            };
            return{
                access_token: this.jwtService.sign(payload),
            }
        }
    }

