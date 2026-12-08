
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CriarUsuarioDTO {
  @IsString()
  @IsNotEmpty({ message: 'O campo nome não pode ser vazio' })
  nome!: string;

  @IsEmail({}, { message: 'Informe um email válido' })
  @IsNotEmpty({ message: 'O email é obrigatório' })
  email!: string;

  @IsString()
  @IsNotEmpty({ message: 'A senha é obrigatória' })
  @MinLength(6, {
    message: 'A senha deve ter no mínimo 6 caracteres',
  })
  senha!: string;

  @IsString()
  @IsNotEmpty({ message: 'O CPF é obrigatório' })
  cpf!: string;

  @ValidateIf((dto) => dto.tipo_usuario === 'Cliente')
  @IsString()
  @IsNotEmpty({ message: 'O endereço é obrigatório para clientes' })
  endereco?: string;

  @IsString()
  @IsNotEmpty({ message: 'O telefone é obrigatório' })
  telefone!: string;

  @ValidateIf((dto) => dto.tipo_usuario === 'Funcionario')
  @IsString()
  @IsNotEmpty({
    message: 'Cargo é obrigatório para funcionário',
  })
  cargo?: string;

  @IsString()
  @IsIn(['Cliente', 'Funcionario'])
  @IsNotEmpty({ message: 'O tipo do usuário é obrigatório' })
  tipo_usuario!: string;
}
