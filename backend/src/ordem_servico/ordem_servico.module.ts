import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrdemServicoService } from './ordem_servico.service';
import { OrdemServicoController } from './ordem_servico.controller';

import { OrdemServico } from './entities/ordem_servico.entity';
import { Diagnostico } from './entities/diagnostico.entity';
import { Orcamento } from './entities/orcamento.entity';
import { AcaoReparo } from './entities/acao_reparo.entity';
import { HistoricoStatusOS } from './entities/historico_status_os.entity';

import { Cliente } from '../usuarios/entities/cliente.entity';
import { Funcionario } from '../usuarios/entities/funcionario.entity';
import { Usuario } from '../usuarios/entities/usuarios.entity';
import { Aparelho } from '../aparelhos/entities/aparelhos.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OrdemServico,
      Diagnostico,
      Orcamento,
      AcaoReparo,
      HistoricoStatusOS,
      Cliente,
      Funcionario,
      Usuario,
      Aparelho,
    ]),
  ],
  providers: [OrdemServicoService],
  controllers: [OrdemServicoController],
})
export class OrdemServicoModule {}