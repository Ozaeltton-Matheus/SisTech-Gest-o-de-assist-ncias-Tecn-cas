import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { OrdemServicoService } from './ordem_servico.service';
import { CriarOrdemServicoDto } from './dto/criar-ordem-servico.dto';
import { RegistrarDiagnosticoDto } from './dto/registrar-diagnostico.dto';
import { CriarOrcamentoDto } from './dto/criar-orcamento.dto';
import { RegistrarAcaoReparoDto } from './dto/registrar-acao-reparo.dto';
import { AtualizarStatusDto } from './dto/atualizar-status.dto';
import { FinalizarOrdemServicoDto } from './dto/finalizar-ordem-servico.dto';
import { StatusOS } from '../ordem_servico/enums/status-os.enum';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { TipoUsuario } from '../auth/tipo-usuario.enum';
import { UsuarioPublico } from '../usuarios/interfaces/usuario-publico.interface';

interface RequestAutenticada extends Request {
  user: UsuarioPublico;
}

@Controller('ordens-servico')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(TipoUsuario.ADMIN, TipoUsuario.FUNCIONARIO)
export class OrdemServicoController {
  constructor(private readonly service: OrdemServicoService) {}

  @Post()
  criar(@Body() dto: CriarOrdemServicoDto, @Req() req: RequestAutenticada) {
    return this.service.criar(dto, req.user.id_usuario);
  }

  @Get()
  @Roles(TipoUsuario.ADMIN, TipoUsuario.FUNCIONARIO, TipoUsuario.CLIENTE)
  listar(@Query('status') status: StatusOS | undefined, @Req() req: RequestAutenticada) {
    const filtroStatus = status && Object.values(StatusOS).includes(status) ? status : undefined;
    return this.service.listar(filtroStatus, req.user);
  }

  @Get(':id')
  @Roles(TipoUsuario.ADMIN, TipoUsuario.FUNCIONARIO, TipoUsuario.CLIENTE)
  consultar(@Param('id', ParseIntPipe) id: number, @Req() req: RequestAutenticada) {
    return this.service.consultar(id, req.user);
  }

  @Patch(':id/diagnostico')
  registrarDiagnostico(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarDiagnosticoDto,
    @Req() req: RequestAutenticada,
  ) {
    return this.service.registrarDiagnostico(id, dto, req.user.id_usuario);
  }

  @Post(':id/orcamento')
  gerarOrcamento(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CriarOrcamentoDto,
  ) {
    return this.service.gerarOrcamento(id, dto);
  }

  @Post(':id/acoes-reparo')
  registrarAcao(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RegistrarAcaoReparoDto,
    @Req() req: RequestAutenticada,
  ) {
    return this.service.registrarAcao(id, dto, req.user.id_usuario);
  }

  @Patch(':id/status')
  atualizarStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarStatusDto,
    @Req() req: RequestAutenticada,
  ) {
    return this.service.atualizarStatus(id, dto, req.user.id_usuario);
  }

  @Post(':id/finalizar')
  finalizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: FinalizarOrdemServicoDto,
    @Req() req: RequestAutenticada,
  ) {
    return this.service.finalizar(id, dto, req.user.id_usuario);
  }
}