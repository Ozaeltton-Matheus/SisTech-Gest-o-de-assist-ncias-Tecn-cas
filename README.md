# SisTech — Gestão de Assistências Técnicas

Projeto desenvolvido para a disciplina de Projeto Integrador I do curso de Tecnologia em Sistemas para a Internet.

## 1. Sobre o projeto

O SisTech é um sistema web desenvolvido para auxiliar no gerenciamento de assistências técnicas, centralizando informações de clientes, funcionários, aparelhos e ordens de serviço.

O sistema busca facilitar a organização dos atendimentos, o gerenciamento dos aparelhos e o acompanhamento dos serviços de manutenção.

## 2. Funcionalidades

- Cadastro e autenticação de usuários.
- Diferenciação de perfis de acesso.
- Gerenciamento de aparelhos.
- Abertura e gerenciamento de ordens de serviço.
- Registro de problemas relatados pelos clientes.
- Gerenciamento de diagnósticos e reparos.
- Controle dos status das ordens de serviço.
- Painel de funcionários.
- Portal do cliente.

## 3. Tecnologias utilizadas

| Tecnologia | Aplicação |
|---|---|
| Angular | Desenvolvimento do frontend |
| TypeScript | Linguagem de programação |
| Tailwind CSS | Estilização |
| NestJS | Desenvolvimento do backend |
| TypeORM | Mapeamento objeto-relacional |
| PostgreSQL | Banco de dados |
| Docker | Containerização do ambiente |
| Passport | Autenticação |
| JWT | Autenticação por tokens |
| Bcrypt | Hash e proteção de senhas |
| Git e GitHub | Controle de versão |

## 4. Arquitetura do sistema

O sistema está organizado em três camadas principais:

- **Frontend:** desenvolvido em Angular, responsável pelas interfaces e interação com os usuários.
- **Backend:** desenvolvido em NestJS, responsável pelas regras de negócio, autenticação e comunicação com o banco de dados.
- **Banco de dados:** PostgreSQL, responsável pelo armazenamento das informações.

## 5. Equipe e divisão de responsabilidades

### 5.1 Geilson de Freitas Pereira

**Área: Banco de Dados e gerenciamento de aparelhos**

- Modelagem do banco de dados.
- Elaboração do Diagrama Entidade-Relacionamento (DER).
- Criação e organização das tabelas.
- Definição dos relacionamentos, chaves primárias e estrangeiras.
- Implementação do banco de dados PostgreSQL.
- Desenvolvimento das funcionalidades de gerenciamento de aparelhos.
- Implementação das operações CRUD de aparelhos (criação, consulta, atualização e exclusão).

### 5.2 Ozaeltton Matheus da Silva Medeiros

**Área: Backend — Usuários, autenticação e infraestrutura**

- Organização e configuração inicial da estrutura de pastas do projeto.
- Criação das entidades de usuários.
- Desenvolvimento das funcionalidades de gerenciamento de usuários.
- Implementação do cadastro de usuários.
- Desenvolvimento do sistema de login.
- Implementação da autenticação utilizando JWT.
- Implementação do hash de senhas utilizando Bcrypt.
- Verificação de senhas durante o processo de login.
- Diferenciação dos perfis de acesso.
- Criação e configuração do ambiente de desenvolvimento.
- Containerização do ambiente utilizando Docker.
- Criação de rotas, serviços e validações relacionados aos usuários.
- Integração das funcionalidades com o banco de dados.

### 5.3 Marcos Henrique Costa da Silva

**Área: Backend — Ordens de serviço**

- Desenvolvimento do módulo de ordens de serviço.
- Implementação das funcionalidades de gerenciamento dos atendimentos.
- Desenvolvimento das funcionalidades de diagnóstico.
- Controle dos status das ordens de serviço.
- Implementação das etapas de acompanhamento dos reparos.
- Integração das ordens de serviço com os demais módulos do sistema.
- Comunicação com o banco de dados.

### 5.4 Ronald Willy de Macedo França

**Área: Frontend — Angular**

- Desenvolvimento das interfaces utilizando Angular.
- Implementação das telas de login e cadastro.
- Desenvolvimento do painel dos funcionários.
- Desenvolvimento do portal do cliente.
- Criação dos componentes e formulários.
- Integração do frontend com a API.
- Implementação da navegação entre as páginas.
- Ajustes de usabilidade e responsividade das interfaces.

## 6. Backend: autenticação e autorização

O backend utiliza Passport Local no processo de login e JWT nos endpoints autenticados.

As senhas dos usuários são protegidas utilizando Bcrypt, responsável pela geração e verificação dos hashes de senha.

Para configurar o ambiente, copie `.env.example` para `.env` e substitua `JWT_SECRET` por um segredo aleatório privado, com pelo menos 32 caracteres.

`JWT_EXPIRES_IN` define a duração do access token em segundos, com valor padrão de 900 segundos.

O arquivo `.env` não deve ser versionado.

O banco de dados também pode ser configurado pelas seguintes variáveis:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

O TypeORM permanece com `synchronize: false`.

## 7. Regras de acesso

- O cadastro público (`POST /usuarios`) sempre cria usuários com perfil `CLIENTE`; receber `tipo_usuario` é rejeitado pela validação estrita.
- Somente usuários `ADMIN` podem listar ou atualizar usuários ou criar contas com perfil específico por `POST /usuarios/admin`.
- `GET /usuarios/me` e `GET /auth/profile` retornam somente os dados públicos do usuário autenticado.
- As rotas de ordens de serviço exigem JWT e perfil `ADMIN` ou `FUNCIONARIO`.
- Senhas e hashes não são incluídos nas respostas da API.

## 8. Limitações atuais

As ordens de serviço atuais são mantidas somente em memória e não possuem relação persistida com a entidade `usuario`.

O campo textual `cliente` não comprova a identidade do usuário. Por esse motivo, clientes ainda não podem consultar suas próprias ordens de serviço pela API.

Para habilitar essa funcionalidade, será necessário persistir as ordens de serviço e adicionar, por migration, uma chave estrangeira vinculada ao usuário cliente. As consultas e alterações deverão filtrar os registros por essa chave no backend.

Nenhuma migration foi criada para essa implementação.

## 9. Exemplos de requisições

### 9.1 Login

**Endpoint:** `POST /auth/login`

```http
POST /auth/login
Content-Type: application/json

{
  "email": "cliente@example.com",
  "senha": "senha-cadastrada"
}
```

Resposta:

```json
{
  "access_token": "...",
  "user": {
    "id_usuario": 1,
    "email": "cliente@example.com",
    "tipo_usuario": "CLIENTE",
    "ativo": true
  }
}
```

### 9.2 Consultar perfil autenticado

**Endpoint:** `GET /auth/profile`

```http
GET /auth/profile
Authorization: Bearer <access_token>
```

### 9.3 Listar usuários

**Endpoint:** `GET /usuarios`

Requer autenticação e perfil `ADMIN`.

```http
GET /usuarios
Authorization: Bearer <access_token>
```

### 9.4 Criar ordem de serviço

**Endpoint:** `POST /ordens-servico`

Requer autenticação e perfil `ADMIN` ou `FUNCIONARIO`.

```http
POST /ordens-servico
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "cliente": "Cliente",
  "equipamento": "Notebook",
  "defeitoRelatado": "Não liga"
}
```

### 9.5 Consultar ordem de serviço

**Endpoint:** `GET /ordens-servico/1`

Requer autenticação e perfil `ADMIN` ou `FUNCIONARIO`.

```http
GET /ordens-servico/1
Authorization: Bearer <access_token>
```

## 10. Instalação e execução

### 10.1 Frontend (Angular)

No terminal, acesse a pasta do frontend:

```bash
cd frontend
npm install
npm start
```

### 10.2 Backend (NestJS)

Configure as variáveis de ambiente descritas na seção 6.

Acesse a pasta do backend:

```bash
cd backend
npm install
```

O PostgreSQL é utilizado como banco de dados e o ambiente pode ser executado com Docker.

## 11. Considerações finais

O desenvolvimento do SisTech proporcionou a aplicação prática dos conhecimentos adquiridos durante o curso, envolvendo modelagem de banco de dados, desenvolvimento web, autenticação, integração de sistemas e trabalho colaborativo.

O projeto busca oferecer uma solução para auxiliar na organização e no gerenciamento dos processos de uma assistência técnica, reunindo em um único sistema as principais operações relacionadas aos atendimentos e serviços de manutenção.
