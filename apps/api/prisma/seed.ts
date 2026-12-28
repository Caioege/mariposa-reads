import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { buildMatchHash, INITIAL_USER_BOOKS } from '@mariposa/shared';
import { hashPassword } from '../src/lib/auth';

const prisma = new PrismaClient();

async function main() {
  console.log('🦋 Populando banco MySQL do Mariposa...');
  const defaultHash = hashPassword('mariposa123');

  const caio = await prisma.user.upsert({
    where: { handle: '@caio.mariposa' },
    update: {},
    create: {
      name: 'Caio',
      handle: '@caio.mariposa',
      email: 'caio@mariposa.local',
      passwordHash: defaultHash,
      bio: 'Lendo de madrugada sob o abajur. Nacionais, ficção especulativa e releituras a dois.',
      yearlyGoal: 24,
      shelfTheme: 'walnut',
    },
  });
  if (caio.passwordHash === 'local-only') {
    await prisma.user.update({ where: { id: caio.id }, data: { passwordHash: defaultHash } });
  }

  const ana = await prisma.user.upsert({
    where: { handle: '@ana.leituras' },
    update: {},
    create: {
      name: 'Ana',
      handle: '@ana.leituras',
      email: 'ana@mariposa.local',
      passwordHash: defaultHash,
      bio: 'Café quente, post-its coloridos e romances que ficam ecoando por semanas.',
      yearlyGoal: 30,
      shelfTheme: 'walnut',
    },
  });
  if (ana.passwordHash === 'local-only') {
    await prisma.user.update({ where: { id: ana.id }, data: { passwordHash: defaultHash } });
  }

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
  const nacionaisUbIds: string[] = [];
  const casalUbIds: string[] = [];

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

    if (item.customShelves.includes('Nacionais')) nacionaisUbIds.push(caioUb.id);
    if (item.customShelves.includes('Casal')) casalUbIds.push(caioUb.id);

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

  // Prateleiras customizadas iniciais
  const shelfNacionais = await prisma.shelf.upsert({
    where: { userId_slug: { userId: caio.id, slug: 'nacionais' } },
    update: {},
    create: {
      userId: caio.id,
      name: 'Nacionais',
      slug: 'nacionais',
      description: 'Literatura brasileira que aquece o peito',
      sortOrder: 0,
    },
  });
  for (let i = 0; i < nacionaisUbIds.length; i += 1) {
    await prisma.shelfItem.upsert({
      where: { shelfId_userBookId: { shelfId: shelfNacionais.id, userBookId: nacionaisUbIds[i] } },
      update: {},
      create: { shelfId: shelfNacionais.id, userBookId: nacionaisUbIds[i], position: i },
    });
  }

  const shelfCasal = await prisma.shelf.upsert({
    where: { userId_slug: { userId: caio.id, slug: 'pra-ler-juntos' } },
    update: {},
    create: {
      userId: caio.id,
      name: 'Pra ler juntos',
      slug: 'pra-ler-juntos',
      description: 'Fila compartilhada do casal',
      sortOrder: 1,
    },
  });
  for (let i = 0; i < casalUbIds.length; i += 1) {
    await prisma.shelfItem.upsert({
      where: { shelfId_userBookId: { shelfId: shelfCasal.id, userBookId: casalUbIds[i] } },
      update: {},
      create: { shelfId: shelfCasal.id, userBookId: casalUbIds[i], position: i },
    });
  }

  // Buddy Read Torto Arado (Caio & Ana)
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

  console.log('✅ Seed base concluído (Caio, Ana, 14 livros, prateleiras e Leitura a Dois).');

  // Comunidade viva para Feed e Página do Livro
  const communitySpecs = [
    {
      name: 'Mariana',
      handle: '@mari.paginas',
      email: 'mariana@mariposa.local',
      bio: 'Viciada em realismo mágico, nacionais e chá de camomila à noite.',
      yearlyGoal: 40,
    },
    {
      name: 'Lucas',
      handle: '@lucas.scifi',
      email: 'lucas@mariposa.local',
      bio: 'Ficção científica, calhamaços de fantasia e café sem açúcar.',
      yearlyGoal: 28,
    },
    {
      name: 'Bia',
      handle: '@bia.classicos',
      email: 'bia@mariposa.local',
      bio: 'Releituras de Machado, Clarice e todo livro que parte o coração.',
      yearlyGoal: 32,
    },
  ];

  const communityUsers = new Map<string, { id: string; name: string }>();
  for (const spec of communitySpecs) {
    const u = await prisma.user.upsert({
      where: { handle: spec.handle },
      update: {},
      create: {
        ...spec,
        passwordHash: defaultHash,
        shelfTheme: 'walnut',
      },
    });
    communityUsers.set(spec.handle, { id: u.id, name: u.name });
  }

  const mari = communityUsers.get('@mari.paginas')!;
  const lucas = communityUsers.get('@lucas.scifi')!;
  const bia = communityUsers.get('@bia.classicos')!;

  const bookByTitle = async (title: string) =>
    prisma.book.findFirst({ where: { title } });

  const seedReviews: Array<{
    userId: string;
    title: string;
    status: 'READ' | 'READING';
    rating: number;
    review: string;
    hasSpoiler?: boolean;
    session?: { start: number; end: number; minutes: number; note: string };
    quote?: { text: string; page: number };
  }> = [
    {
      userId: mari.id,
      title: 'Torto Arado',
      status: 'READ',
      rating: 5,
      review:
        'Terminei ontem chorando no sofá. A forma como o Itamar dá voz à memória das irmãs e à luta pela terra é inesquecível.',
      session: { start: 210, end: 264, minutes: 48, note: 'Último capítulo de uma vez só!' },
      quote: {
        text: 'Porque eu também sei que a nossa vida é mais valiosa que qualquer coisa.',
        page: 218,
      },
    },
    {
      userId: lucas.id,
      title: 'Torto Arado',
      status: 'READ',
      rating: 4.5,
      review:
        'Quando a terceira narradora entra como uma encantada e revela o peso dos antepassados sobre o próprio destino de Água Negra, o livro explode em outro nível.',
      hasSpoiler: true,
    },
    {
      userId: lucas.id,
      title: 'Duna',
      status: 'READING',
      rating: 5,
      review:
        'Worldbuilding absurdamente detalhado. Arrakis vira um personagem vivo desde as primeiras cinquenta páginas.',
      session: { start: 180, end: 245, minutes: 62, note: 'Capítulo da tempestade no deserto' },
    },
    {
      userId: bia.id,
      title: 'Dom Casmurro',
      status: 'READ',
      rating: 5,
      review:
        'Cada vez que releio percebo o quanto Bentinho manipula a gente desde a primeira página. Clássico eterno!',
      quote: {
        text: 'A vida é uma ópera, e uma grande ópera.',
        page: 41,
      },
    },
    {
      userId: mari.id,
      title: 'Cem Anos de Solidão',
      status: 'READ',
      rating: 5,
      review:
        'O final em que Aureliano Babilônia decifra os pergaminhos de Melquíades exatamente enquanto o vento apaga Macondo é o encerramento mais genial que já li.',
      hasSpoiler: true,
    },
    {
      userId: bia.id,
      title: 'Tudo é Rio',
      status: 'READ',
      rating: 4.5,
      review:
        'Uma prosa líquida e cortante. Li em dois dias porque não conseguia largar antes de dormir.',
      session: { start: 120, end: 210, minutes: 55, note: 'Madrugada adentro' },
    },
    {
      userId: lucas.id,
      title: 'O Problema dos 3 Corpos',
      status: 'READ',
      rating: 4.5,
      review:
        'Sci-fi hard da melhor qualidade. O jogo de realidade virtual dos três sóis é hipnotizante.',
    },
    {
      userId: mari.id,
      title: 'A Hora da Estrela',
      status: 'READ',
      rating: 5,
      review:
        'Clarice conseguiu colocar o universo inteiro em menos de 90 páginas. Macabéa mora no meu coração.',
    },
  ];

  const createdReviewIds: string[] = [];

  for (const sr of seedReviews) {
    const bk = await bookByTitle(sr.title);
    if (!bk) continue;

    const totalPages = bk.pages ?? 260;
    const currentPage = sr.status === 'READ' ? totalPages : sr.session?.end ?? Math.round(totalPages * 0.4);
    const ub = await prisma.userBook.upsert({
      where: { userId_bookId: { userId: sr.userId, bookId: bk.id } },
      update: {
        review: sr.review,
        reviewHasSpoiler: Boolean(sr.hasSpoiler),
        rating: sr.rating,
        status: sr.status,
      },
      create: {
        userId: sr.userId,
        bookId: bk.id,
        status: sr.status,
        format: 'PHYSICAL',
        currentPage,
        progressPct: Math.min(100, (currentPage / totalPages) * 100),
        rating: sr.rating,
        readCount: sr.status === 'READ' ? 1 : 0,
        review: sr.review,
        reviewHasSpoiler: Boolean(sr.hasSpoiler),
        finishedAt: sr.status === 'READ' ? new Date('2026-12-26T22:00:00Z') : null,
      },
    });
    createdReviewIds.push(ub.id);

    if (sr.session) {
      const existingSess = await prisma.readingSession.count({ where: { userBookId: ub.id } });
      if (existingSess === 0) {
        await prisma.readingSession.create({
          data: {
            userId: sr.userId,
            userBookId: ub.id,
            startPage: sr.session.start,
            endPage: sr.session.end,
            durationMinutes: sr.session.minutes,
            note: sr.session.note,
          },
        });
      }
    }

    if (sr.quote) {
      const existingQuote = await prisma.readingNote.count({ where: { userBookId: ub.id } });
      if (existingQuote === 0) {
        await prisma.readingNote.create({
          data: {
            userId: sr.userId,
            userBookId: ub.id,
            content: sr.quote.text,
            page: sr.quote.page,
            isQuote: true,
          },
        });
      }
    }
  }

  // Algumas curtidas e comentários iniciais no Feed
  if (createdReviewIds[0]) {
    await prisma.feedLike.upsert({
      where: {
        userId_targetType_targetId: {
          userId: caio.id,
          targetType: 'REVIEW',
          targetId: createdReviewIds[0],
        },
      },
      update: {},
      create: { userId: caio.id, targetType: 'REVIEW', targetId: createdReviewIds[0] },
    });
    await prisma.feedLike.upsert({
      where: {
        userId_targetType_targetId: {
          userId: ana.id,
          targetType: 'REVIEW',
          targetId: createdReviewIds[0],
        },
      },
      update: {},
      create: { userId: ana.id, targetType: 'REVIEW', targetId: createdReviewIds[0] },
    });
    const cCount = await prisma.feedComment.count({
      where: { targetType: 'REVIEW', targetId: createdReviewIds[0] },
    });
    if (cCount === 0) {
      await prisma.feedComment.create({
        data: {
          userId: ana.id,
          targetType: 'REVIEW',
          targetId: createdReviewIds[0],
          content: 'Estou lendo junto com o Caio e já estou completamente presa nessa história!',
          hasSpoiler: false,
        },
      });
    }
  }

  console.log('✅ Comunidade populada (Mariana, Lucas, Bia, resenhas com spoilers, sessões e curtidas).');
}

main()
  .catch((e) => {
    console.error('❌ Erro no seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
