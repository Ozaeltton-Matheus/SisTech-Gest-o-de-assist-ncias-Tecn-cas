
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { Usuario } from '../usuarios/entities/usuarios.entity';
import { OrdemServico } from '../ordens-servico/entities/ordem-servico.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgrespassword',
  database: process.env.DB_NAME || 'sistech_db',
  entities: [Usuario, OrdemServico],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
