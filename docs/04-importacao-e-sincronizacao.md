# 04 — Importação e Sincronização de Dados

## Resumo realista por plataforma

Nem todo aplicativo de leitura permite integração direta. Para não prometer o que quebra depois, a estratégia do Mariposa separa **importação** (trazer seu histórico com segurança) de **sincronização contínua** (manter atualizado).

| Plataforma | API oficial aberta? | Estratégia de importação no Mariposa | Sincronização contínua |
| --- | --- | --- | --- |
| **Skoob** | Não (endpoints internos sofrem bloqueios/instabilidade) | **Script assistido no navegador** (o usuário roda logado, sem entregar senha) + **upload CSV** (formato `skoob-exporter`/Goodreads) | Re-importação incremental idempotente |
| **Goodreads** | Não (API pública encerrada para novas chaves) | **Upload CSV oficial** (`Meus Livros → Importar e Exportar`) | Re-importação incremental idempotente |
| **The StoryGraph** | Não pública | **Upload CSV oficial** (enviado por e-mail pelo StoryGraph) | Re-importação incremental idempotente |
| **Bookmory** | Não pública | **Exportação Excel/CSV** com mapeamento flexível de colunas | Re-importação manual |
| **Kindle** | Local no dispositivo | Upload do arquivo **`My Clippings.txt`** (citações e destaques) | Upload incremental sem duplicar |
| **Hardcover** | **Sim — GraphQL oficial** | Importação direta via **token pessoal** (`api.hardcover.app/v1/graphql`) | **Sync bidirecional real (opcional)** |

---

## 1. Skoob — Estratégia em 3 Camadas

Como o Skoob não oferece exportação nativa em CSV nem API oficial estável:

1. **Camada A — Coleta assistida pelo próprio usuário (recomendada):**
   - O Mariposa fornece um **script/bookmarklet transparente** que o usuário copia e executa no console do navegador enquanto já está logado no próprio perfil do Skoob (`skoob.com.br/usuario/ID`).
   - **Vantagens:** o Mariposa **nunca pede nem armazena a senha do Skoob** e evita bloqueios de IP/CAPTCHA do lado do servidor.
   - O script gera um arquivo `.json` ou `.csv` local com título, autor, ISBN, status, nota, páginas lidas, datas e resenha.
2. **Camada B — CSV compatível com `skoob-exporter` / Goodreads:**
   - Se o usuário já exportou seu Skoob usando ferramentas da comunidade (como `arturcp/skoob-exporter`, `Calcule Tudo`, ou exportação manual), o mesmo importador lê o CSV direto.
3. **Camada C — Fallback manual/IA para estantes antigas:**
   - Caso alguma estante trave no site do Skoob, o usuário também pode colar uma lista simples em CSV (`Título,Autor,Status,Nota`) ou ajustar na prévia do Mariposa antes de salvar.

---

## 2. Mapeamento de Colunas — Goodreads CSV

O CSV oficial do Goodreads usa codificação UTF-8 e costuma envolver ISBNs como `="9788535914849"`. Nosso parser (`packages/shared/src/importers.ts`) já remove automaticamente `="`, aspas e apóstrofos.

| Coluna Goodreads | Campo Mariposa | Transformação |
| --- | --- | --- |
| `ISBN13` / `ISBN` | `book.isbn13` / `book.isbn10` | Limpa caracteres não numéricos (`=`/`"`/`'`) |
| `Title` | `book.title` | Trim + preservação de subtítulo |
| `Author` / `Additional Authors` | `book.author` | Junta autores principais |
| `Number of Pages` | `book.pages` | Inteiro positivo (fallback enriquecido via API) |
| `Exclusive Shelf` | `userBook.status` | `read` → `read`, `currently-reading` → `reading`, `to-read` → `want_to_read`, outros → `want_to_read` |
| `My Rating` | `userBook.rating` | `0` → `null` (sem nota); `1..5` → float |
| `Date Read` | `userBook.finishedAt` | `YYYY/MM/DD` → ISO `YYYY-MM-DD` |
| `Date Added` | `userBook.addedAt` | ISO `YYYY-MM-DD` |
| `Bookshelves` | `shelves[]` | Separa por vírgula e ignora prateleiras exclusivas |
| `My Review` | `userBook.review` | Preserva texto completo |
| `Private Notes` | `readingNotes[]` | Importa como nota privada (`isPrivate: true`) |
| `Read Count` | `userBook.readCount` | Inteiro `>= 1` quando `read` |
| `Binding` | `userBook.format` | Detecta `Kindle`/`eBook` → `ebook`, `Audio` → `audiobook`, demais → `physical` |

---

## 3. Mapeamento de Colunas — The StoryGraph CSV

| Coluna StoryGraph | Campo Mariposa | Transformação |
| --- | --- | --- |
| `ISBN/UID` | `book.isbn13` | Aceita apenas se tiver 10 ou 13 dígitos |
| `Title` | `book.title` | Trim |
| `Authors` | `book.author` | Trim |
| `Format` | `userBook.format` | `print` → `physical`, `digital`/`ebook` → `ebook`, `audio` → `audiobook` |
| `Read Status` | `userBook.status` | `did-not-finish` → `dnf`, demais mapeamento direto |
| `Star Rating` | `userBook.rating` | Preserva frações (`3.5`, `4.25` arredondado para passo `0.5`) |
| `Last Date Read` / `Dates Read` | `userBook.finishedAt` | Extrai última data válida |
| `Read Count` | `userBook.readCount` | Inteiro |
| `Review` | `userBook.review` | Texto |
| `Moods` / `Pacing` / `Tags` | `tags[]` / `shelves[]` | Mantém como metadados e tags |

---

## 4. Pipeline Técnico de Importação (Idempotente)

```text
[Upload CSV / JSON]
        │
        ▼
[Detecção automática do formato]  (Skoob / Goodreads / StoryGraph / Genérico)
        │
        ▼
[Normalização]  (ISBN limpo, datas ISO, status, notas 0.5–5.0)
        │
        ▼
[Reconciliação / Matching sem duplicar]
   1º por ISBN-13 exato
   2º por ISBN-10 exato
   3º por hash(titulo_normalizado + autor_principal)
        │
        ▼
[Enriquecimento assíncrono em fila]
   BrasilAPI ISBN → Google Books API → Open Library API (capas, páginas, sinopse)
        │
        ▼
[Tela de Prévia para o Usuário]
   Mostra: novos livros, atualizações (ex: nova nota/data) e possíveis conflitos
        │
        ▼
[Commit Transacional no MySQL] + registro em `import_jobs`
```

> **Idempotência:** se você re-importar o mesmo CSV mês que vem, nenhum livro é duplicado — apenas o que mudou (status, nota, data de término ou resenha) é atualizado.

---

## 5. Sincronização Real com Hardcover (GraphQL)

Entre os apps modernos, o **Hardcover** se destaca por disponibilizar uma **API GraphQL oficial** (`https://api.hardcover.app/v1/graphql`) autenticada por token pessoal gerado nas configurações da conta do usuário.

No Mariposa (Fase 2), a tabela `external_connections` permitirá:
- Conectar seu token do Hardcover (armazenado criptografado no backend).
- **Pull:** trazer mudanças de status, meia-estrela e datas do Hardcover para o Mariposa.
- **Push:** enviar automaticamente quando você terminar um livro ou alterar sua nota no Mariposa.

E para **zero lock-in**, o Mariposa sempre terá **Exportar Tudo (CSV padrão Goodreads + JSON completo com notas/citações/lombadas)** em 1 clique.
