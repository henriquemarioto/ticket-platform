import { PrismaClient } from '@prisma/client';
import { DEMO_PASSWORD, DEMO_USERS, resetDemoData } from '../src/lib/demo/reset-demo-data';

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;

const prisma = new PrismaClient({
  datasources: connectionString
    ? {
        db: {
          url: connectionString,
        },
      }
    : undefined,
});

async function main() {
  const isProduction =
    process.env.APP_ENV === 'production' ||
    (process.env.NODE_ENV === 'production' &&
      process.env.APP_ENV !== 'development' &&
      process.env.APP_ENV !== 'local');

  if (isProduction) {
    console.log('Ambiente de produção detectado. Pulando execução de seed de teste.');
    return;
  }

  if (process.env.SEED_ONLY_IF_EMPTY === 'true' && (await prisma.event.findFirst({ select: { id: true } }))) {
    console.log('O banco já tem eventos: dados mantidos. Para apagar e recriar tudo, rode `npm run db:seed`.');
    return;
  }

  console.log('Iniciando carga da seed...');
  const { events, removedUsers } = await prisma.$transaction(resetDemoData, { timeout: 60_000 });

  console.log(`✅ Seed executada: ${events} eventos criados e ${removedUsers} contas de visitantes removidas.`);
  console.log(`Contas de demonstração (senha: ${DEMO_PASSWORD}):`);
  DEMO_USERS.forEach(({ email, role }) => console.log(`   - ${role}: ${email}`));
}

main()
  .catch((e) => {
    console.error('❌ Erro no script de seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
