import { IsOptional, IsString } from 'class-validator';

export class FinalizarOrdemServicoDto {
  @IsOptional()
  @IsString()
  observacao?: string;
}