import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { buildMatchHash, INITIAL_USER_BOOKS } from '@mariposa/shared';

const prisma = new PrismaClient();

async function main() {
  console.log('🦋 Populando banco MySQL do Mariposa...');

  const caio = await prisma.user.upsert({
    where: { handle: '@caio.mariposa' },
    update: {},
    create: {
      name: 'Caio',
      handle: '@caio.mariposa',
      email: 'caio@mariposa.local',
      passwordHash: 'local-only',
      bio: 'Lendo de madrugada sob o abajur. Nacionais, ficção especulativa e releituras a dois.',
      yearlyGoal: 24,
      shelfTheme: 'walnut',
    },
  });

  const ana = await prisma.user.upsert({
    where: { handle: '@ana.leituras' },
    update: {},
    create: {
      name: 'Ana',
      handle: '@ana.leituras',
      email: 'ana@mariposa.local',
      passwordHash: 'local-only',
      bio: 'Café quente, post-its coloridos e romances que ficam ecoando por semanas.',
      yearlyGoal: 30,
      shelfTheme: 'walnut',
    },
  });

  const statusMap = {
    want_to_read: 'WANT_TO_READ',
    reading: 'READING',
    read: 'READ',
    dnf: 'DNF',
  } as const;

  const formatMap = {
    physical: 'PHYSICAL',
    ebook: 'EBOOK',
    audiobook: 'AUDIOBOOK',
  } as const;

  let tortoBookId = '';

  for (const item of INITIAL_USER_BOOKS) {
    const b = item.book;
    const matchHash = buildMatchHash(b.title, b.author);

    const book = await prisma.book.upsert({
      where: b.isbn13 ? { isbn13: b.isbn13 } : { id: b.id },
      update: {},
      create: {
        isbn13: b.isbn13 ?? null,
        title: b.title,
        author: b.author,
        publisher: b.publisher,
        publishedYear: b.year,
        pages: b.pages,
        synopsis: b.synopsis,
        genres: b.genres,
        spineColor: b.spineColor,
        spineAccent: b.spineAccent,
        matchHash,
      },
    });

    if (b.title === 'Torto Arado') tortoBookId = book.id;

    const progressPct = b.pages > 0 ? Math.min(100, (item.currentPage / b.pages) * 100) : 0;
    const caioUb = await prisma.userBook.upsert({
      where: { userId_bookId: { userId: caio.id, bookId: book.id } },
      update: {},
      create: {
        userId: caio.id,
        bookId: book.id,
        status: statusMap[item.status],
        format: formatMap[item.format],
        currentPage: item.currentPage,
        progressPct,
        rating: item.rating,
        readCount: item.readCount,
        isFavorite: item.isFavorite,
        favoriteRank: item.favoriteRank ?? null,
        review: item.review ?? null,
        moods: item.moods,
        startedAt: item.startedAt ? new Date(item.startedAt) : null,
        finishedAt: item.finishedAt ? new Date(item.finishedAt) : null,
      },
    });

    if (item.notes.length > 0) {
      const existingNotes = await prisma.readingNote.count({ where: { userBookId: caioUb.id } });
      if (existingNotes === 0) {
        await prisma.readingNote.createMany({
          data: item.notes.map((n) => ({
            userId: caio.id,
            userBookId: caioUb.id,
            content: n.text,
            page: n.page ?? null,
            isQuote: Boolean(n.isQuote),
          })),
        });
      }
    }
  }

  // Buddy Read Torto Arado (Caio & Ana) com notas seladas anti-spoiler
  if (tortoBookId) {
    const anaUb = await prisma.userBook.upsert({
      where: { userId_bookId: { userId: ana.id, bookId: tortoBookId } },
      update: {},
      create: {
        userId: ana.id,
        bookId: tortoBookId,
        status: 'READING',
        format: 'PHYSICAL',
        currentPage: 196,
        progressPct: 74.24,
      },
    });

    const anaNotesCount = await prisma.readingNote.count({ where: { userBookId: anaUb.id } });
    if (anaNotesCount === 0) {
      await prisma.readingNote.createMany({
        data: [
          {
            userId: ana.id,
            userBookId: anaUb.id,
            content:
              'A cena da noite da colheita me deixou completamente arrepiada — olha a força da voz da Belonísia aqui.',
            page: 190,
            spoilerPage: 190,
          },
          {
            userId: ana.id,
            userBookId: anaUb.id,
            content:
              'Não acredito no que acontece com o pai delas logo depois... me manda mensagem quando chegar aqui!',
            page: 194,
            spoilerPage: 194,
          },
        ],
      });
    }

    await prisma.buddyRead.upsert({
      where: { inviteCode: 'TORTO-2026' },
      update: {},
      create: {
        bookId: tortoBookId,
        title: 'Leitura a Dois — Torto Arado',
        inviteCode: 'TORTO-2026',
        members: {
          create: [
            { userId: caio.id, currentPage: 168 },
            { userId: ana.id, currentPage: 196 },
          ],
        },
      },
    });
  }

  console.log('✅ Seed concluído com sucesso (Caio, Ana, 14 livros e Leitura a Dois).');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
