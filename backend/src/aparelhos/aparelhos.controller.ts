import { JwtAuthGuard } from './../auth/guards/jwt-auth.guard';
import { Body, Controller, UseGuards, Patch, Get, Param, ParseIntPipe, Post, Delete } from '@nestjs/common';
import { AparelhosService } from './aparelhos.service';
import { CriarAparelhoDTO } from './dto/criar-aparelho.dto';
import { AtualizarAparelhoDTO } from './dto/update-aparelho.dto';

@UseGuards(JwtAuthGuard)
@Controller('aparelhos')
export class AparelhosController {
    constructor ( private readonly service: AparelhosService ) {}

    @Get()
    listar() {
        return this.service.listar();
    }

    @Get(':id')
    buscarPorId(
        @Param('id', ParseIntPipe) id: number,
    ) {
        return this.service.buscarPorId(id);
    }

    @Post()
    criarAparelho(@Body() criarAparelhoDTO: CriarAparelhoDTO) {
        return this.service.criarAparelho(criarAparelhoDTO);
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
