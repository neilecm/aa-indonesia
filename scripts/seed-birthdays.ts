import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const INITIAL_BIRTHDAYS: Array<{ displayName: string; date: string }> = [
  { displayName: "Ash B", date: "2025-05-07" },
  { displayName: "Manuel A.", date: "2023-12-11" },
  { displayName: "Paul Colston", date: "2015-07-20" },
  { displayName: "Tobi", date: "2024-12-29" },
  { displayName: "Paolo", date: "2024-11-16" },
  { displayName: "J. Miro", date: "2024-06-26" },
  { displayName: "Jan Bebe", date: "2024-02-23" },
  { displayName: "Vano", date: "2023-06-18" },
  { displayName: "Andreas", date: "2014-10-14" },
  { displayName: "Yuho", date: "2016-08-08" },
  { displayName: "Alex", date: "2018-01-19" },
  { displayName: "Brayan", date: "2025-02-24" },
  { displayName: "Yanti", date: "2003-02-01" },
  { displayName: "Peter from Perth", date: "2004-01-01" },
  { displayName: "Julius", date: "2024-12-07" },
  { displayName: "Frederic", date: "2017-03-21" },
  { displayName: "Dave T", date: "2025-04-24" },
  { displayName: "Iwan", date: "2022-05-10" },
  { displayName: "Mal", date: "2023-08-04" },
  { displayName: "Bob B", date: "2006-04-16" },
  { displayName: "Joe C", date: "2017-01-01" },
  { displayName: "Rodney LV", date: "2020-01-03" },
  { displayName: "Richo", date: "2025-03-24" },
  { displayName: "Benson K", date: "2018-01-25" },
  { displayName: "Denis from the Netherlands", date: "2024-05-15" },
  { displayName: "Daniel Raj", date: "2024-09-04" },
  { displayName: "Reva M", date: "2025-06-10" },
  { displayName: "Eva", date: "2024-11-10" },
  { displayName: "Lou", date: "2026-04-04" },
  { displayName: "Jen", date: "2025-04-12" },
  { displayName: "Rafal", date: "2014-11-03" },
  { displayName: "Ferdy", date: "2022-12-18" },
  { displayName: "Neil ECM from Brazil", date: "2025-05-21" },
  { displayName: "Yarra Rama", date: "2025-03-05" },
  { displayName: "Adam", date: "2025-04-06" },
  { displayName: "Marshall Raj", date: "2020-07-21" },
  { displayName: "Anjas", date: "2025-11-17" },
  { displayName: "Brian W", date: "1995-08-27" },
  { displayName: "Gary", date: "2025-09-14" },
  { displayName: "Eric", date: "2026-01-14" },
  { displayName: "Marlina", date: "2025-08-18" },
  { displayName: "Andre Z", date: "2026-09-16" },
  { displayName: "Curtis C", date: "2008-06-24" },
  { displayName: "Connor O.", date: "2026-08-29" },
  { displayName: "Marvella", date: "2026-10-25" },
  { displayName: "Cael", date: "2026-11-21" },
];

async function main() {
  let created = 0;
  let skipped = 0;
  for (const row of INITIAL_BIRTHDAYS) {
    const sobrietyStartDate = new Date(`${row.date}T00:00:00.000Z`);
    const existing = await prisma.sobrietyRecord.findFirst({
      where: {
        displayName: row.displayName,
        sobrietyStartDate,
      },
    });
    if (existing) {
      skipped += 1;
      continue;
    }
    await prisma.sobrietyRecord.create({
      data: {
        displayName: row.displayName,
        sobrietyStartDate,
        availableToSponsor: false,
      },
    });
    created += 1;
  }
  const total = await prisma.sobrietyRecord.count();
  console.log(`Seeded AA Birthdays: created=${created}, skipped=${skipped}, total=${total}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
