# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).
O projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [0.1.0] - 2026-12-30

### Adicionado
- Base do MyMoney (Fastify + Drizzle + SQLite, React + Vite).
- Autenticação: login por senha, login por código temporário, sessão em cookie.
- Perfis `gestor` e `usuario` com área administrativa de usuários.
- Pedidos de "esqueci minha senha" com geração de senha temporária pelo gestor.
- Configurações de marca: nome do app, logomarca e favicon.
- Barra superior com logo, nome, configurações, admin e sair.
- Script de cópia de migrations para o `dist` (deploy Hostinger).
- Scripts de diagnóstico `db-status.mjs` e `fix-migrations.mjs`.

### Alterado
- `better-sqlite3` fixado em `^12.11.1` por causa do binário nativo para Node 22.
- `MIGRATIONS_DIR` prefere `dist/db/migrations` (runtime) e cai para `src`.