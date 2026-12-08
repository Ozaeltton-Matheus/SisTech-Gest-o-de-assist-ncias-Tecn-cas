import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOrdemServico1763300200000 implements MigrationInterface {
  name = 'CreateOrdemServico1763300200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "ordem_servico" (
        "id" SERIAL NOT NULL,
        "cliente" VARCHAR(255) NOT NULL,
        "equipamento" VARCHAR(255) NOT NULL,
        "defeitoRelatado" TEXT NOT NULL,
        "diagnostico" TEXT,
        "servico" TEXT,
        "valorMaoDeObra" DOUBLE PRECISION,
        "valorPecas" DOUBLE PRECISION,
        "status" VARCHAR(30) NOT NULL DEFAULT 'Recebido',
        "acoesReparo" TEXT[] NOT NULL DEFAULT '{}',
        "criadaEm" TIMESTAMPTZ NOT NULL,
        "atualizadaEm" TIMESTAMPTZ NOT NULL,
        CONSTRAINT "PK_ordem_servico" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "ordem_servico"`);
  }
}
