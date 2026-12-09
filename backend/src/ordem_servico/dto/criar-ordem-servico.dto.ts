import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

export class CriarOrdemServicoDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_cliente!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  id_aparelho!: number;

  @IsString()
  @IsNotEmpty()
  defeito_relatado!: string;

  @IsOptional()
  @IsString()
  observacoes?: string;
}