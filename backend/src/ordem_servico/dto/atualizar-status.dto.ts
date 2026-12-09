import { IsEnum, IsOptional, IsString } from 'class-validator';
import { StatusOS } from '../enums/status-os.enum';

export class AtualizarStatusDto {
  @IsEnum(StatusOS)
  status!: StatusOS;

  @IsOptional()
  @IsString()
  observacao?: string;
}