import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsDateString, Min } from 'class-validator';

export class CriarOrcamentoDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  valor_mao_obra!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  valor_pecas!: number;

  @IsOptional()
  @IsDateString()
  validade?: string;
}