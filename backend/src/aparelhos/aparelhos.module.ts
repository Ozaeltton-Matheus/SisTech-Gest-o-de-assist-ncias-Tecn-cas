
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AparelhosController } from './aparelhos.controller';
import { AparelhosService } from './aparelhos.service';

import { Aparelho } from './entities/aparelhos.entity';
import { Marca } from './entities/marca.entity';
import { Modelo } from './entities/modelo.entity';
import { Tipo_aparelho } from './entities/tipo_aparelho.entity';

import { OrdemServico } from '../ordem_servico/entities/ordem_servico.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Aparelho,
      Marca,
      Modelo,
      Tipo_aparelho,
      OrdemServico,
    ]),
  ],
  controllers: [AparelhosController],
  providers: [AparelhosService],
})
export class AparelhosModule {}
