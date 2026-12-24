Debug PostgreSQL permission


Test PostgreSQL credentials directly
docker exec -e PGPASSWORD=bankflow_dev bankflow-postgres \
  psql -h 127.0.0.1 -U bankflow -d bankflow_dev \
  -c "SELECT current_user, current_database();"

Inspect Prisma configuration
cat prisma.config.ts
cat prisma/schema.prisma

Check PostgreSQL permissions
docker exec -it bankflow-postgres \
  psql -U bankflow -d bankflow_dev \
  -c "SELECT
    current_user,
    has_database_privilege(current_user, current_database(), 'CONNECT') AS can_connect,
    has_database_privilege(current_user, current_database(), 'CREATE') AS can_create,
    has_schema_privilege(current_user, 'public', 'CREATE') AS can_create_schema,
    (SELECT rolcreatedb FROM pg_roles WHERE rolname = current_user) AS can_create_database;"

Verify Prisma environment
cat .env
npm ls prisma @prisma/client
npx prisma -v


Check your apps/api/.env
DATABASE_URL="postgresql://bankflow:bankflow_dev@localhost:5432/bankflow_dev?schema=public"

Verify the loaded environment: From apps/api
node -e "require('dotenv').config(); const u = new URL(process.env.DATABASE_URL); console.log({user:u.username, host:u.hostname, port:u port, database:u.pathname, passwordPresent:!!u.password})"

node -e 'require("dotenv").config(); console.log("DATABASE_URL loaded:", !!process.env.DATABASE_URL)'
expect
DATABASE_URL loaded: true

node -e 'require("dotenv").config(); const u = new URL(process.env.DATABASE_URL); console.log(u.hostname, u.port, u.pathname, u.username)'
expect
localhost 5432 /bankflow_dev bankflow

Check what's running
brew services list
lsof -nP -iTCP:5432 -sTCP:LISTEN
docker port bankflow-postgres


restart Docker PostgreSQL
docker compose -f docker/docker-compose.yml restart postgres


Update Docker Compose
docker/docker-compose.yml
ports:
  - "5433:5432"
The format is HOST_PORT:CONTAINER_PORT.
- 5433: Port exposed on your Mac.
- 5432: PostgreSQL's internal Docker port.

docker compose -f docker/docker-compose.yml down
docker compose -f docker/docker-compose.yml up -d

Update Prisma connection
DATABASE_URL="postgresql://bankflow:bankflow_dev@localhost:5433/bankflow_dev?schema=public"