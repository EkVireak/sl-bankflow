
Project architecture
bankflow/
│
├── apps/
│   ├── web/                 # React + Vite
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── layouts/
│   │   │   ├── routes/
│   │   │   ├── hooks/
│   │   │   ├── lib/
│   │   │   └── types/
│   │   └── package.json
│   │
│   └── api/                 # NestJS
│       ├── src/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── customers/
│       │   ├── accounts/
│       │   ├── transactions/
│       │   ├── reports/
│       │   └── audit-logs/
│       └── package.json
│
├── docker-compose.yml
├── README.md
└── package.json




Check your development environment:
node -v
npm -v
docker --version
docker compose version
git --version

Recommended minimums:
- Node.js 22 LTS
- npm 10+
- Docker Desktop installed and running
- Git installed




Initial commands:
mkdir bankflow
cd bankflow

git init

mkdir apps
cd apps

npm create vite@latest web -- --template react-ts
npx @nestjs/cli new api

cd ..




Start the database:
docker compose -f docker/docker-compose.yml up -d

Check its status:
docker ps

Verify PostgreSQL:
docker exec -it bankflow-postgres \
  psql -U bankflow -d bankflow_dev \
  -c "SELECT version();"



Install Prisma: Run from the repository root:
npm install -D prisma@6 --workspace=api
npm install @prisma/client@6 @nestjs/config --workspace=api

Initialize Prisma
cd apps/api
npx prisma init --datasource-provider postgresql
npx prisma migrate dev --name init


restart Docker PostgreSQL
docker compose -f docker/docker-compose.yml restart postgres


Build the NestJS Prisma integration
From apps/api:
npx nest generate module prisma
npx nest generate service prisma