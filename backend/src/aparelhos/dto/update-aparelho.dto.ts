import { PartialType } from '@nestjs/mapped-types';
import { CriarAparelhoDTO } from './criar-aparelho.dto';

export class AtualizarAparelhoDTO extends PartialType(
    CriarAparelhoDTO
) {}