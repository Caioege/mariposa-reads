# 04 — Importação e Sincronização de Dados

## Resumo realista por plataforma

Nem todo aplicativo de leitura permite integração direta. A estratégia do Mariposa separa **importação segura** (sem nunca pedir senha de terceiros) de **sincronização contínua**.

| Plataforma | API oficial aberta? | Estratégia de importação no Mariposa | Sincronização contínua |
| --- | :---: | :--- | :--- |
| **Skoob** | Não | **Assistente Guiado em 3 etapas** (`SkoobMigrationWizard`: script local rodado pelo usuário logado → conferência → importação) + upload CSV | Re-importação incremental idempotente |
| **Goodreads** | Não (encerrada) | **Upload CSV oficial** (`Meus Livros → Importar e Exportar`) | Re-importação incremental idempotente |
| **The StoryGraph** | Não pública | **Upload CSV oficial** preservando meia-estrela, humor, ritmo e tags | Re-importação incremental idempotente |
| **Bookmory** | Não pública | **Exportação Excel/CSV** com mapeamento flexível de colunas | Re-importação manual |
| **Kindle** | Local no dispositivo | Upload do arquivo **`My Clippings.txt`** (citações e destaques) | Upload incremental sem duplicar |
| **Hardcover** | **Sim — GraphQL oficial** | Importação direta via **token pessoal** (`api.hardcover.app/v1/graphql`) | **Sync bidirecional real (opcional)** |

---

## 1. Skoob — Assistente Guiado em 3 Etapas (`SkoobMigrationWizard`)

Disponível em **Mais → Importar & Backup → Assistente guiado do Skoob** (e também no estado vazio da tela inicial e da estante):

1. **Etapa 1 — Exportar:** instruções claras + botão para copiar o script local (o usuário roda logado no próprio navegador, **sem entregar senha**), além de área de upload direto caso já tenha o `.csv` (Skoob, Goodreads ou StoryGraph).
2. **Etapa 2 — Conferir:** prévia com contagem de livros detectados, status e opção de enriquecimento automático de capas reais.
3. **Etapa 3 — Pronto!:** resumo da importação (`criados`, `atualizados`, `capas enriquecidas`) com atalho direto para a estante.

---

## 2. Mapeamento de Colunas — Goodreads CSV

O parser ([`packages/shared/src/importers.ts`](../packages/shared/src/importers.ts)) remove automaticamente wrappers `="..."` de ISBNs e suporta UTF-8:

| Coluna Goodreads | Campo Mariposa | Transformação |
| --- | --- | --- |
| `ISBN13` / `ISBN` | `book.isbn13` / `book.isbn10` | Limpa caracteres não numéricos (`=`/`"`/`'`) |
| `Title` / `Author` | `book.title` / `book.author` | Trim + higienização MARC/NFC |
| `Number of Pages` | `book.pages` | Inteiro positivo (fallback enriquecido via API) |
| `Exclusive Shelf` | `userBook.status` | `read`, `currently-reading` → `reading`, `to-read` → `want_to_read` |
| `My Rating` | `userBook.rating` | `0` → `null`; `1..5` → float |
| `Date Read` / `Date Added` | `userBook.finishedAt` / `addedAt` | `YYYY/MM/DD` → ISO `YYYY-MM-DD` |
| `Bookshelves` | `shelves[]` | Separa por vírgula e ignora prateleiras exclusivas |
| `My Review` / `Private Notes` | `userBook.review` / `readingNotes[]` | Preserva texto completo (notas marcadas como privadas) |
| `Read Count` / `Binding` | `userBook.readCount` / `format` | Detecta `Kindle`/`eBook`/`Audio`/`physical` |

---

## 3. Mapeamento de Colunas — The StoryGraph CSV

| Coluna StoryGraph | Campo Mariposa | Transformação |
| --- | --- | --- |
| `ISBN/UID` | `book.isbn13` | Aceita apenas 10 ou 13 dígitos |
| `Title` / `Authors` | `book.title` / `book.author` | Trim |
| `Format` | `userBook.format` | `print` → `physical`, `digital`/`ebook` → `ebook`, `audio` → `audiobook` |
| `Read Status` | `userBook.status` | `did-not-finish` → `dnf`, demais mapeamento direto |
| `Star Rating` | `userBook.rating` | Preserva frações em passo `0.5` |
| `Last Date Read` | `userBook.finishedAt` | Extrai última data válida |
| `Moods` / `Pacing` / `Tags` | `moods[]` / `shelves[]` | Mantém como metadados e tags |

---

## 4. Pipeline Técnico de Importação (Idempotente)

```text
[Upload CSV / JSON / My Clippings.txt]
        │
        ▼
[Detecção automática do formato]  (Skoob / Goodreads / StoryGraph / Genérico)
        │
        ▼
[Normalização + Higienização Unicode/MARC]
        │
        ▼
[Reconciliação sem duplicar]
   1º por ISBN-13 exato
   2º por ISBN-10 exato
   3º por hash(titulo_normalizado + autor_principal)
        │
        ▼
[Enriquecimento automático de capas e sinopses]
   BrasilAPI ISBN → Apple Books BR (600×900) → Google Books → Open Library (cover_i real)
        │
        ▼
[Commit Transacional no MySQL] + registro em `ImportJob`
```

> **Idempotência:** re-importar o mesmo CSV não duplica livros — apenas atualiza status, nota, data ou resenha.

---

## 5. Sincronização Real com Hardcover (GraphQL)

- Conecta o token pessoal do usuário (`https://api.hardcover.app/v1/graphql`) armazenado com criptografia **AES-256-GCM** na tabela `ExternalConnection`.
- Permite **Pull** (trazer status, meia-estrela e datas) e exportação aberta completa em **CSV (Goodreads)** e **JSON** em **Mais → Importar & Backup**.
