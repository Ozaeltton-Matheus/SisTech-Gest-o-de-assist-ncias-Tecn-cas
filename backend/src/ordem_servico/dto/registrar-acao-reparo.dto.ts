import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegistrarAcaoReparoDto {
  @IsString()
  @IsNotEmpty()
  descricao!: string;

  @IsOptional()
  @IsString()
  observacoes?: string;
}