import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegistrarDiagnosticoDto {
  @IsString()
  @IsNotEmpty()
  descricao!: string;

  @IsOptional()
  @IsString()
  observacoes?: string;
}