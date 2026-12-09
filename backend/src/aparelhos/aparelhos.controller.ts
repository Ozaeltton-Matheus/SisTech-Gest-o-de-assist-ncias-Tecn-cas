
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AparelhosService } from './aparelhos.service';
import { CriarAparelhoDTO } from './dto/criar-aparelho.dto';
import { AtualizarAparelhoDTO } from './dto/update-aparelho.dto';

@UseGuards(JwtAuthGuard)
@Controller('aparelhos')
export class AparelhosController {
    constructor(private readonly service: AparelhosService) { }

    @Get()
    listar() {
        return this.service.listar();
    }


    @Get('clientes')
    listarClientes() {
        return this.service.listarClientes();
    }

    @Get('marcas')
    listarMarcas() {
        return this.service.listarMarcas();
    }

    @Get('tipos')
    listarTipos() {
        return this.service.listarTipos();
    }

    @Get('modelos')
    listarModelos() {
        return this.service.listarModelos();
    }



    @Get(':id')
    buscarPorId(@Param('id', ParseIntPipe) id: number) {
        return this.service.buscarPorId(id);
    }

    @Post()
    criarAparelho(@Body() dto: CriarAparelhoDTO) {
        return this.service.criarAparelho(dto);
    }

    @Patch(':id')
    atualizarParcial(
        @Param('id', ParseIntPipe) id: number,
        @Body() dados: AtualizarAparelhoDTO,
    ) {
        return this.service.atualizarParcial(id, dados);
    }

    @Delete(':id')
    remover(@Param('id', ParseIntPipe) id: number) {
        return this.service.remover(id);
    }
}
