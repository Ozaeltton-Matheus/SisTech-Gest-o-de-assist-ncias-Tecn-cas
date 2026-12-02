import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { jest } from '@jest/globals';
import { OrdemServico } from './entities/ordem-servico.entity';
import { StatusOS } from './entities/status-os.enum';
import { CriarOrdemServicoDto } from './dto/criar-ordem-servico.dto';
import { OrdensServicoService } from './ordens-servico.service';

describe('OrdensServicoService', () => {
  let service: OrdensServicoService;
  const manager = {
    save: jest.fn(async (_entity, order) => ({ id: 1, ...order })),
  };
  const repository = {
    find: jest.fn(),
    findOneBy: jest.fn(),
    save: jest.fn(),
    manager: {
      transaction: jest.fn(async callback => callback(manager)),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdensServicoService,
        {
          provide: getRepositoryToken(OrdemServico),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get<OrdensServicoService>(OrdensServicoService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('creates an order inside a database transaction', async () => {
    const dto: CriarOrdemServicoDto = {
      cliente: 'Cliente',
      equipamento: 'Notebook',
      defeitoRelatado: 'Não liga',
    };

    await expect(service.criar(dto)).resolves.toMatchObject({
      id: 1,
      cliente: dto.cliente,
      status: StatusOS.RECEBIDO,
    });

    expect(repository.manager.transaction).toHaveBeenCalledTimes(1);
    expect(manager.save).toHaveBeenCalledWith(
      OrdemServico,
      expect.objectContaining({
        cliente: dto.cliente,
        equipamento: dto.equipamento,
        defeitoRelatado: dto.defeitoRelatado,
        status: StatusOS.RECEBIDO,
      }),
    );
  });
});
