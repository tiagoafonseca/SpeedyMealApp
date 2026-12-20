# SpeedyMeal MVP — Receitas Rápidas e Meal Prep (desenho)

Data: 2026-12-06 · Estado: rascunho para aprovação

## 1. Intenção e porquê

A SpeedyMeal é hoje uma app de procura de receitas em inglês (TheMealDB), com
Descobrir, Favoritos e Perfil. O objetivo do MVP é transformá-la numa app
**minimalista, em português de Portugal, centrada na utilidade prática**:
cozinhar depressa e organizar a semana.

Público: pessoas com pouco tempo (estudantes, jovens profissionais), praticantes
de desporto amador e quem quer organizar refeições e poupar tempo e dinheiro.

Dois pilares no MVP:

1. **Receitas rápidas e informativas** — percebe-se logo, sem ler a receita,
   quanto demora, quão difícil é e o que é preciso.
2. **Meal Prep** — planear a semana, saber o que comprar e quanto tempo dura
   cada refeição.

O pilar "Atletas" **não** faz parte do MVP.

Princípios de produto: informação primeiro (tempo e dificuldade no cartão),
poucos toques (2–3 até uma receita útil), passos curtos e numerados,
consistência (mesmo modelo de receita e componentes em todas as secções).

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**

- Cartão e detalhe de receita com tempo, dificuldade, tags e conservação.
- Pesquisa e navegação sobre **todas** as receitas da TheMealDB (a app não se
  prende às receitas rápidas).
- Receitas "speedy" (≤ 20 min, curadas): um **filtro Speedy** na pesquisa e uma
  secção/tab "Rápidas" com filtros por tempo, dificuldade e tags.
- Plano semanal (almoço/jantar), porções por receita, lista de compras agrupada
  por categoria com checkbox.
- Favoritos, plano, lista de compras marcada e preferências **guardados na
  conta** (tabelas no Supabase), para persistirem ao trocar de telemóvel
  (ver 5.6).
- Notificações locais às 13h e 20h (hora local do telemóvel), com o conteúdo
  ligado ao plano.
- Autenticação mantida (email + password, recuperação de password), com
  **2FA por código de email** (ver 5.8).
- Interface toda em PT-PT. Nomes de ingredientes e medidas também em PT-PT,
  na unidade em que a receita os escreve (sem conversão; ver 5.3 e 5.4).
- Light e dark mode (**última** fase do MVP).

**Não-objetivos (fora do MVP)**

- Macros, kcal e qualquer informação nutricional (decisão do autor: não entram).
- Funcionamento offline: a app precisa de rede para abrir receitas.
- Sincronização em tempo real entre dois aparelhos abertos ao mesmo tempo e
  edição sem rede.
- Cálculo de necessidades calóricas, comunidade, receitas criadas pelo
  utilizador, monetização, pilar Atletas.
- Tradução do nome e dos passos das receitas da TheMealDB (ver 5.4).
- Conversão de unidades (chávenas, colheres, libras, onças) para o sistema
  métrico (decisão do autor).
- Notificações remotas/push (só locais).
- Google Sign-In e bloqueio biométrico (change OpenSpec existente, não
  implementada).
- 2FA verificado no servidor (Edge Functions / códigos próprios).

**Anti-objetivos (falhar mesmo que "funcione")**

- Um utilizador conseguir ler ou alterar os dados de outro.
- Perder os favoritos que já estão no telemóvel ao passar para a conta.
- Parecer que algo ficou guardado quando a gravação falhou.
- Cartões com informação inventada ou estimada sem revisão: tempo, dificuldade
  e conservação têm de ser dados revistos pelo autor.
- Lista de compras com somas erradas (melhor listar duas linhas do que somar
  mal unidades diferentes).
- Traduções de ingredientes adivinhadas: um ingrediente sem entrada no
  dicionário curado mostra o nome original em inglês.
- Ficar com uma sessão guardada no telemóvel antes de o código de email ser
  verificado (uma app fechada a meio do login não pode ficar autenticada).
- Notificações que se tornem ruído (mensagem sempre igual, sem relação com o
  plano) ou que insistam depois de o utilizador as desligar.

## 3. Restrições

- Stack existente: Expo 58 / React Native 0.88, React Navigation 7
  (NativeStack + BottomTabs), Context + hooks, AsyncStorage, Supabase (Auth e
  base de dados).
  Segue-se o que já existe; novas dependências só as necessárias
  (`expo-notifications`).
- Reutilizar o tema existente (`src/constants/theme.ts`: `Colors`, `Fonts`,
  `Radius`, `Shadow`) e os componentes (`RecipeCard`, `CategoryChip`,
  `SearchBar`). Evitar cores hexadecimais soltas nos ecrãs, para o dark mode
  no fim ser uma troca de tokens e não uma reescrita.
- Fonte de receitas: TheMealDB (só dá nome, categoria, área, ingredientes,
  instruções, imagem e `strTags` incompletas; **não** dá tempo, dificuldade,
  conservação, porções-base nem tags úteis).
- Acessibilidade: contraste AA, áreas de toque ≥ 44 pt.
- Animações discretas, só onde ajudam (transições, marcar item da lista).
- A change OpenSpec `add-google-signin-biometric-lock` (Google Sign-In e
  bloqueio biométrico) **não faz parte deste MVP e não é implementada**
  (decisão do autor). Fica como está, só em planeamento.

## 4. Abordagens consideradas

### 4.1 Fonte dos metadados (tempo, dificuldade, conservação)

1. **Ficheiro curado pelo autor, ligado ao `idMeal`** — escolhida. Dados certos,
   implementação simples; custo: preencher o ficheiro. Rascunho gerado por
   Claude para o autor rever.
2. Estimativa por regras — rejeitada: "≤ 20 min" e conservação seriam palpites,
   contra o anti-objetivo de informação inventada.
3. Tabela Supabase — rejeitada para o MVP (mais trabalho; só compensa se o
   catálogo crescer com frequência). O ficheiro é desenhado para migrar para
   Supabase depois.

### 4.2 Fonte das receitas

Mantém-se a TheMealDB (decisão do autor), e a app continua a navegar e
pesquisar **toda a API** (nome, ingrediente, categorias). O conjunto curado
(≈ 50–80 receitas) é uma **camada de metadados por cima**: só as receitas
curadas têm tempo, dificuldade, tags, porções-base e conservação, e só elas
entram no filtro Speedy e na secção Rápidas. As restantes aparecem como hoje
(imagem, nome, categoria), sem esses dados.

### 4.3 Conteúdo das notificações

- A. Texto fixo repetido — rejeitada (vira ruído).
- **B. Texto dependente do plano, com fallback genérico — escolhida** (decisão
  do autor). Como o telemóvel não deixa uma notificação repetida mudar de
  texto, a app agenda **as notificações dos próximos 7 dias (14 no total)** e
  reagenda sempre que o plano muda ou a app abre. Qualquer ranhura sem receita
  planeada (e o caso de o utilizador nunca ter usado o plano) usa o texto
  genérico da opção A.

### 4.4 Onde guardar os dados do utilizador

1. **Supabase como fonte de verdade, com cópia local** — escolhida. Os dados
   seguem a conta; a cópia local mostra-os logo ao abrir. Gravar exige rede
   (a app já precisa de rede para abrir receitas).
2. Só no telemóvel (versão anterior deste desenho) — rejeitada pelo autor: ao
   trocar de aparelho perde-se tudo.
3. Edição sem rede com fila de sincronização — rejeitada: obriga a resolver
   conflitos, trabalho que o MVP não justifica.

## 5. Desenho

### 5.1 Modelo de dados

**`RecipeMeta`** (ficheiro curado, por `idMeal`):

| Campo             | Notas                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `idMeal`          | chave, igual à da TheMealDB                                                                                                   |
| `nome`, `imagem`  | cópia (snapshot) do nome e do URL da imagem da API, para a tab Rápidas mostrar os cartões logo, sem dezenas de chamadas à API |
| `revisto`         | boolean; só as entradas com `revisto: true` aparecem na app                                                                   |
| `tempoMin`        | tempo total em minutos; Rápidas = `tempoMin ≤ 20`                                                                             |
| `dificuldade`     | `facil` \| `media` \| `dificil`                                                                                               |
| `tags`            | PT-PT, ex.: `vegetariano`, `sem gluten`, `alto em proteina`                                                                   |
| `porcoesBase`     | porções para que as quantidades da API estão escritas                                                                         |
| `boaParaMealPrep` | boolean                                                                                                                       |
| `conservacao`     | `{ local: 'frigorifico' \| 'congelador', dias: number }` (pode haver as duas entradas)                                        |

Os campos snapshot (`nome`, `imagem`) são gerados por um script
a partir da API na altura da curadoria; o **detalhe completo** (quantidades,
passos) continua a vir da API por `idMeal` ao abrir a receita. Os campos
que o autor revê são os de metadados (tempo, dificuldade, tags, porções,
conservação, meal prep).

**`Recipe`** = `Meal` da API + `RecipeMeta`. Os ecrãs trabalham com `Recipe`;
o cartão recebe `Recipe` (ou o sumário + meta). **Receitas sem meta**
(qualquer receita da API fora da curadoria, e favoritos antigos) são normais na
app: mostram-se sem tempo/dificuldade/conservação, sem falhar.

**Dicionário de ingredientes** (ficheiro curado, nome do ingrediente na
TheMealDB → `{ nome, categoria }`): `nome` é o nome em PT-PT e `categoria` é
`talho` | `peixe` | `frescos` | `mercearia` | `laticinios` | `outros`. A
procura ignora maiúsculas/minúsculas, espaços e plural simples (como em 5.3).
Ingredientes sem entrada mostram o nome original e vão para "Outros". Como a
app mostra qualquer receita da API, o rascunho cobre **toda** a lista de
ingredientes da TheMealDB (`list.php?i=list`), não só os das receitas curadas.
É usado no Detalhe (ingredientes) e na lista de compras (nome e grupo).

**`PlanEntry`**: `{ data: 'YYYY-MM-DD', refeicao: 'almoco' | 'jantar',
idMeal, porcoes }`. Uma entrada por ranhura. Guardado na conta (ver 5.6).
`porcoes` é `null` para receitas sem meta (ver 5.3).

**Lista de compras** é **derivada** do plano (não é guardada), exceto o estado
das checkboxes, que se guarda por (semana, chave do ingrediente).

### 5.2 Ecrãs e navegação

Tab bar: **Início · Rápidas · Meal Prep · Favoritos**. O Perfil deixa de ter tab
e passa a abrir-se por um ícone no cabeçalho do Início (decisão minha).

- **Início**: mantém o que existe hoje (pesquisa por nome e por ingrediente
  sobre toda a API, chips de categorias, feed variado, ecrã de resultados),
  traduzido para PT-PT, com um **chip "Speedy"** na pesquisa/feed. Com o chip
  ativo, só aparecem receitas curadas com ≤ 20 min (a interseção dos
  resultados da API com o conjunto curado). Pode ter uma faixa "Rápidas para
  hoje" a apontar para a tab Rápidas; ícone de Perfil no cabeçalho. O botão
  flutuante "Surpreende-me" mantém-se como hoje (receita aleatória de toda a
  API) e continua escondido no Detalhe e no Perfil.
- **Rápidas**: vista dedicada às receitas curadas (≤ 20 min), com cartões
  informativos, barra de pesquisa e filtros por tempo, dificuldade e tags. Os
  filtros por tempo/dificuldade/tags só fazem sentido sobre receitas com meta,
  por isso aplicam-se aqui e, quando ativados no Início, excluem as receitas
  sem meta.
- **A pesquisa percebe português** (decisão do autor). O texto escrito é
  normalizado (sem acentos, minúsculas, singular) e dividido em termos; cada
  termo é reconhecido como ingrediente (dicionário, 5.1), categoria
  (`src/data/categorias.json`), cozinha (`src/data/cozinhas.json`, formas no
  feminino e no masculino) ou palavra de prato (`src/data/pratos.json`, ex.:
  "caril" → `curry`, "sopa" → `soup`). Ganha a expressão mais comprida
  ("peito de frango" antes de "frango"); palavras de ligação ("de", "com",
  "receita"…) são ignoradas; termos desconhecidos seguem tal como escritos
  para a pesquisa por nome.
- Cada termo vira pedidos à API: ingrediente → `filter.php?i=` (e por nome),
  categoria → `filter.php?c=`, cozinha → `filter.php?a=`, prato ou termo
  desconhecido → `search.php?s=`. Os resultados juntam-se sem duplicados e
  ordenam-se pelo número de termos a que cada receita responde ("frango com
  caril" mostra primeiro as receitas de frango que são caril).
- **Detalhe da receita** (partilhado): imagem, nome, chips de tempo /
  dificuldade / tags, **seletor de porções** que reescala as quantidades,
  ingredientes, passos numerados, bloco de conservação, ação "Adicionar ao
  plano" (escolhe dia + almoço/jantar + porções) e favorito.
- **Meal Prep**: plano da semana (segunda a domingo, navegação entre semanas;
  decisão minha), 7 dias × 2 ranhuras, definir/editar porções, atalho para a
  **lista de compras** da semana. Receitas "boas para meal prep" aparecem
  primeiro e com selo no seletor de receitas (ordenar e destacar, **não**
  filtrar).
  - Tocar numa ranhura vazia abre o seletor de receitas (pesquisa sobre toda
    a API, com filtro Speedy; "boas para meal prep" primeiro quando houver
    meta); tocar numa ranhura preenchida permite editar porções, trocar ou
    remover.
  - **Qualquer receita da API pode ser planeada.** Receitas sem meta não têm
    porções-base: ficam com `porcoes = null`, mostram "porções não
    indicadas", e entram na lista de compras com as quantidades tal como
    estão escritas, sem escalar.
  - Adicionar uma receita (a partir do Detalhe) a uma ranhura já preenchida
    pede confirmação para substituir.
  - Hoje e dias futuros são editáveis; dias passados ficam só de leitura.
- **Lista de compras**: ingredientes somados, agrupados por categoria, com
  checkbox e animação discreta ao marcar.
- **Favoritos**: como hoje, com cartões já informativos.
- **Perfil**: mantém-se (conta, terminar sessão) e ganha o interruptor de
  notificações.

### 5.3 Quantidades, porções e soma

O seletor de porções e o escalamento só existem para receitas **com meta**
(que têm `porcoesBase`); nas restantes mostram-se as quantidades originais.

As medidas da API são texto livre (`"200g"`, `"1 cup"`, `"2 tbsp"`, `"Pinch"`).
Regra (decisão do autor): **a medida fica na unidade em que está escrita, sem
conversão**, e é mostrada em PT-PT.

- A app lê o número (inteiro, decimal, fração escrita `1/2` ou `1 1/2`,
  fração Unicode `½`) e a unidade, de uma lista conhecida: `g`, `kg`, `ml`,
  `l`, `oz`, `lb`, `cup`, `tbsp`, `tsp`, `clove`, `tin`/`can`, `slice`,
  `pinch`, `handful`, `bunch`, `sprig`, tamanhos (`large`, `medium`, `small`)
  e número sem unidade (contagem).
- Se conseguir ler, escala por `porcoes / porcoesBase` **na mesma unidade**
  (`2 tbsp` × 1,5 → "3 colheres de sopa") e, na lista de compras, soma
  ingredientes com o mesmo nome **e a mesma unidade escrita**. Unidades
  diferentes ficam em linhas separadas, mesmo `kg` e `g` (`1 kg` e `200 g` de
  frango são duas linhas).
- Se não conseguir ler (texto como "Pinch", "to taste", unidades fora da
  lista), mostra o texto **sem escalar nem somar**, traduzido quando é uma
  expressão conhecida ("Pinch" → "Pitada", "to taste" → "q.b.") e tal como
  está escrito nos outros casos; na lista de compras, mantém a linha à parte.
- Escrita em PT-PT: nome da unidade no singular ou plural ("1 chávena",
  "2 chávenas", "1 libra", "3 dentes"); medidas de cozinha com frações
  ("½ chávena", "1 ½ chávenas"); `g` e `ml` em números inteiros; `kg`, `l`,
  `oz` e `lb` com vírgula decimal ("1,5 kg").
- Ao escalar, as medidas de cozinha (chávenas, colheres, dentes, contagens…)
  arredondam à fração mais próxima (¼, ⅓, ½, ⅔, ¾ ou número inteiro), e o
  singular/plural segue o valor arredondado ("1,1 colher" → "1 colher de sopa").
  Uma quantidade pequena nunca chega a zero: o mínimo é ⅛ ("⅛ colher de chá").
- O seletor de porções vai de 1 a 20 e começa nas porções-base da receita.
- A comparação de nomes de ingredientes ignora maiúsculas/minúsculas e
  espaços, e tolera plural simples (ex.: `egg`/`eggs`).

### 5.4 Idioma

Interface completa em PT-PT (todos os ecrãs existentes, incluindo Auth,
Onboarding e Perfil, passam a PT-PT).

- **Ingredientes e medidas em PT-PT** (decisão do autor): o nome do
  ingrediente vem do dicionário curado (5.1) e a medida é traduzida como em
  5.3. Ingrediente sem entrada no dicionário mostra o nome original.
- **Nome da receita e passos continuam em inglês no MVP** (decisão minha).
  A pesquisa aceita português na mesma (5.2): os termos são trocados pelos
  equivalentes ingleses antes de chamar a API.
- Tags, tempo, dificuldade e conservação (que vêm do ficheiro curado) estão em
  PT-PT. As categorias (chips) e cozinhas aparecem com o primeiro nome PT-PT
  de `categorias.json` / `cozinhas.json`, ou com o nome original se não
  tiverem entrada.

### 5.5 Notificações

- Biblioteca `expo-notifications`, apenas notificações **locais**.
- Horas fixas: **13:00** (almoço) e **20:00** (jantar), na hora e fuso do
  telemóvel.
- Conteúdo: com receita planeada, "Almoço de hoje: <nome> (N porções)" (e
  equivalente para o jantar; sem "(N porções)" quando `porcoes` é `null`); sem receita planeada, texto genérico a convidar
  a planear/ver as Rápidas. Texto em PT-PT; redação final do construtor.
- Agendamento: janela de 7 dias à frente. Reagenda-se (cancelando as
  anteriores) quando: o plano muda, a app abre ou volta ao primeiro plano,
  o utilizador liga as notificações, ou o fuso horário mudou. Passado o fim da
  janela sem abrir a app, não há mais notificações (aceitável).
- Permissão pedida **na primeira abertura do Meal Prep** (decisão minha);
  se recusada, o interruptor do Perfil explica como a ativar nas definições.
- Interruptor no Perfil (ligado por defeito se a permissão for concedida);
  desligado = cancelar tudo agendado.
- Tocar na notificação abre a app no Meal Prep.
- Android exige canal de notificações.
- O alvo de desenvolvimento e aceitação mantém-se **Expo Go no iPhone**
  (como no README). No Android as notificações são "melhor esforço": o
  construtor valida e documenta o comportamento, sem bloquear o MVP.
- Ao terminar sessão, todas as notificações agendadas são canceladas.

### 5.6 Persistência

Os dados do utilizador ficam em **tabelas no Supabase**; o AsyncStorage passa a
ser só uma cópia local.

| Tabela             | Colunas (além de `user_id`)                                    | Chave                           |
| ------------------ | -------------------------------------------------------------- | ------------------------------- |
| `favoritos`        | `id_meal`, `nome`, `imagem`, `categoria` (opcional), `criado_em` | `user_id`, `id_meal`            |
| `plano`            | `data`, `refeicao`, `id_meal`, `nome`, `imagem`, `porcoes` (opcional) | `user_id`, `data`, `refeicao`   |
| `compras_marcadas` | `semana`, `chave_ingrediente` (a linha existe = marcado)         | `user_id`, `semana`, `chave_ingrediente` |
| `preferencias`     | `notificacoes_ligadas`, `tema` (`sistema` | `claro` | `escuro`)   | `user_id`                       |

- **Segurança:** todas as tabelas com Row Level Security; cada utilizador só lê
  e escreve as linhas com o seu `user_id`. Apagar a conta apaga as linhas
  (`on delete cascade`).
- **Esquema versionado** no repositório (`supabase/migrations`).
- **Leitura:** mostra a cópia local e atualiza a partir do servidor ao iniciar
  sessão, ao abrir a app e ao voltar ao primeiro plano.
- **Escrita:** o ecrã atualiza logo; se o servidor recusar ou não houver rede, a
  alteração é desfeita e aparece uma mensagem. Se dois aparelhos mudarem o
  mesmo, vale a última gravação.
- **Cópia local por utilizador**, apagada ao terminar sessão.
- **Favoritos existentes** (chave global `@speedymeal_favourites`): no primeiro
  arranque com sessão são enviados para essa conta, e a chave antiga só é
  apagada depois de a gravação ter sucesso.
- **Notificações:** a preferência segue a conta; a permissão do sistema
  continua a ser de cada telemóvel.

### 5.7 Curadoria dos dados (quem faz o quê)

- **Claude escolhe os candidatos** (≈ 60 receitas da TheMealDB) e gera o
  rascunho: snapshot da API mais proposta de tempo, dificuldade, tags,
  porções, conservação e meal prep, tudo com `revisto: false`.
- **Meta de cobertura:** pelo menos ~25 receitas com `tempoMin ≤ 20`, para que
  Rápidas e o filtro Speedy não fiquem quase vazios. A TheMealDB tem poucas
  receitas assim; se o rascunho não chegar a esse número, o autor é avisado e
  decide (baixar a meta ou aceitar uma secção mais pequena). O catálogo pode
  crescer depois, acrescentando entradas ao ficheiro sem mexer no código.
- **O autor revê** e marca `revisto: true`. Só as entradas revistas contam
  como curadas; as outras comportam-se como receitas sem meta.
  Um script de validação falha se faltar algum campo obrigatório numa entrada
  revista.
- **Dicionário de ingredientes:** Claude gera o rascunho (nome PT-PT e
  categoria) para toda a lista de ingredientes da TheMealDB; o autor revê as
  traduções. Ingredientes, categorias e cozinhas acrescentados depois à API
  chegam pela sincronização diária (5.9); até o PR ser aceite aparecem em
  inglês.

### 5.8 Autenticação e 2FA por código de email

**Abordagem escolhida (decisão do autor):** código de email do Supabase
(`signInWithOtp` / `verifyOtp`), com a regra "password e depois código"
cumprida **pela app, não pelo servidor**. Limitação aceite: quem tiver a
password e chamar a API do Supabase diretamente não é obrigado a passar pelo
código. Justificação: os dados na conta são pouco sensíveis (receitas
favoritas, plano de refeições, preferências), por isso não compensa o custo de
uma verificação no servidor (Edge Functions, tabela de códigos) neste MVP. Com
dados no servidor, essa pessoa também os conseguiria ler. Abordagem alternativa
rejeitada: códigos gerados e validados no servidor.

**Regra:** o código é pedido em **todo o login com password** (que só
acontece no primeiro registo, num telemóvel novo ou depois de terminar
sessão). Restaurar uma sessão válida ao abrir a app **não** pede código.
Não há "lembrar este dispositivo".

**Fluxos**

- **Registo:** `signUp` → o email de confirmação traz um **código** (não link)
  → ecrã de código → `verifyOtp({ type: 'signup' })` cria a sessão.
- **Login:** `signInWithPassword` para validar a password → **terminar logo
  essa sessão** (`signOut`, âmbito local) para não ficar nenhuma sessão
  guardada → `signInWithOtp({ email, options: { shouldCreateUser: false } })`
  envia o código → ecrã de código → `verifyOtp({ type: 'email' })` cria a
  sessão. Se a app fechar a meio, não há sessão guardada e o utilizador
  recomeça.
- **Recuperar password:** mantém-se como está (link por email e página no
  Netlify), porque já exige acesso ao email.
- Contas já existentes passam a pedir código no próximo login.

**Ecrã de código (novo):** campo de 6 dígitos (6 caixas ou um campo com
preenchimento automático `oneTimeCode`), mensagem de que o código foi enviado
para o email indicado, validade do código, botão "Reenviar código" com espera
de 60 s, opção de voltar atrás/mudar de email, erros claros em PT-PT (código
errado, expirado, demasiadas tentativas). Estados de carregamento coerentes com
os ecrãs existentes.

**Emails (templates do Supabase):** dois templates HTML em PT-PT —
"Confirmar conta" (registo) e "Código de entrada" (login) — que mostram o
código com `{{ .Token }}`. O HTML fica no repositório (para versionar) e o
autor cola-o no painel do Supabase (Authentication → Emails). O envio continua
pela Resend.

_Desenho de referência (email de verificação da Expo, fornecido pelo autor):_
fundo branco, uma única coluna centrada, sem imagens pesadas, tipografia
sans-serif. Estrutura, de cima para baixo:

1. Título com emoji, ex.: "🔐 O teu código de verificação SpeedyMeal".
2. Frase curta a explicar ("Introduz este código para continuar na
   SpeedyMeal:").
3. O **código em destaque**: grande, a negrito, com espaçamento largo entre
   dígitos, centrado.
4. Linha pequena a cinzento com a validade ("Este código expira em 10
   minutos.").
5. "Se não pediste este código, podes ignorar este email."
6. Assinatura ("A equipa SpeedyMeal"), linha divisória e rodapé com o
   logótipo/nome SpeedyMeal (sem ícones de redes sociais).

_Botão "copiar":_ não é possível num email (os clientes bloqueiam JavaScript).
O equivalente é: (a) código grande e selecionável no email; (b) assunto claro
e código bem destacado para o Gmail mostrar o seu próprio cartão "Copiar
código" (automático, fora do nosso controlo, só no Gmail); (c) no ecrã de
código da app, `textContentType="oneTimeCode"` / `autoComplete="one-time-code"`
para o teclado do iPhone sugerir o código do Mail com um toque. Não se usa uma
página web para copiar, para não pôr o código num URL.

_Compatibilidade:_ HTML de email clássico (tabelas e estilos inline), sem
JavaScript nem fontes externas, para funcionar em Gmail, Apple Mail e Outlook.
O logótipo, se for imagem, tem de estar num URL público (https); a pasta
`reset-password` já é publicada no Netlify e pode alojá-lo; sem imagem, usa-se o
nome "SpeedyMeal" em texto.

_Configuração manual no painel do Supabase:_ validade do código **10 minutos**
(como no email de referência; o valor predefinido do Supabase é mais longo),
tamanho 6 dígitos, assunto dos emails em PT-PT e confirmação de que o SMTP da
Resend continua ativo.

**Limites a respeitar:** o Supabase limita o reenvio de código (cerca de 1 por
minuto por utilizador) e o número de emails por hora; o ecrã deve tratar
estes erros com mensagem clara e não repetir pedidos em ciclo.

**Textos:** todos os ecrãs de autenticação (Onboarding, Auth, Esqueci-me da
password, Código) em PT-PT. As mensagens de erro do Supabase (em inglês) são
mapeadas para PT-PT quando conhecidas, com mensagem genérica como alternativa.

### 5.9 Sincronização diária com a TheMealDB

**Abordagem escolhida (decisão do autor):** um job diário no GitHub Actions
compara a API com `src/data` e abre um PR para rever; nada muda na app sem
o autor aceitar.

- **Quando:** todos os dias às 05:00 UTC, e à mão (`workflow_dispatch`).
  Localmente: `npm run sync:mealdb`.
- **O que compara:** as listas de ingredientes e de categorias da API
  (`list.php?i=list`, `list.php?c=list`) e as cozinhas que aparecem nas
  receitas (`strArea` de `search.php?f=a` a `z`, sem `Unknown`) com
  `ingredientes.json`, `categorias.json` e `cozinhas.json` (37 cozinhas em
  dezembro de 2026). A lista de cozinhas da API (`list.php?a=list`) não
  serve: traz adjetivos ("American") e as receitas usam o país ("United
  States"). Ingredientes comparam-se como em 5.3 (maiúsculas e plural
  simples não contam como novos).
- **Rascunho da tradução:** pedido ao Claude (`claude-opus-5-5`, resposta em
  JSON validado): nome PT-PT e categoria de supermercado para ingredientes;
  nome e sinónimos para categorias; feminino e masculino para cozinhas.
  Resposta inválida, recusa ou falta de chave → a entrada fica com o nome
  inglês (e categoria `outros`), e o PR avisa.
- **O PR:** acrescenta só as entradas novas no fim de cada ficheiro (o resto
  fica igual, byte a byte), com uma tabela "TheMealDB → nome proposto" para
  rever. Os testes correm antes de abrir o PR.
- **Enquanto houver um PR de sync aberto, o job não faz nada**, para não
  apagar correções do autor no ramo.
- **Falhas da API:** pedidos um de cada vez, com novas tentativas em 429 e
  5xx; uma lista vazia é erro (o job falha em vez de concluir "nada de
  novo").
- **Como chega à app:** os dados vão no bundle; depois do merge, chegam no
  próximo build (ou por EAS Update, se for configurado).
- **Configuração (uma vez):** segredo `ANTHROPIC_API_KEY` no repositório e
  "Allow GitHub Actions to create and approve pull requests" ligado.
- Fica para depois: avisar quando uma receita curada (5.7) muda de nome ou
  desaparece da API.

## 6. Fases (ordem de construção)

1. Modelo de dados e ficheiros curados (receitas e dicionário de
   ingredientes, rascunho para revisão do autor), componente de receita
   partilhado (cartão e detalhe com tempo, dificuldade,
   tags, conservação), tradução da interface para PT-PT.
2. Nova tab bar de 4 tabs (Perfil movido), Início com chip Speedy e a tab
   Rápidas (lista curada, pesquisa, filtros por tempo/dificuldade/tags).
3. Detalhe com seletor de porções e conservação.
4. Dados na conta: tabelas e regras de acesso no Supabase, favoritos a
   sincronizar e envio dos favoritos que já existem no telemóvel.
5. Meal Prep: plano semanal, porções, lista de compras com checkbox, já sobre
   as tabelas.
6. Autenticação: 2FA por código de email (ecrã de código, mudança nos
   fluxos de registo e login, templates HTML dos emails). O código no registo
   já está feito.
7. Notificações locais.
8. Light e dark mode (última).

## 7. O que fica ao construtor

- Nomes de ficheiros, divisão em contextos/hooks e estrutura de pastas,
  seguindo o padrão atual (Context + hooks, `src/screens`, `src/components`).
- Lista exata de unidades e expressões reconhecidas e traduzidas (ver 5.3) e
  algoritmo de leitura das medidas.
- Desenho visual detalhado dos ecrãs dentro das diretrizes (muito espaço em
  branco, cantos arredondados, hierarquia tipográfica, imagem como elemento
  principal).
- Texto exato das notificações e das mensagens vazias/erro, em PT-PT.
- Composição do Início (secções), desde que respeite os princípios.
- Como juntar `Meal` e `RecipeMeta` (cache em memória dos detalhes, etc.).
- Se este plano de trabalho é acompanhado como change OpenSpec ou apenas pelo
  plano de implementação.

## 8. Calls minhas (a rever pelo autor)

- (Decisão do autor) A app pesquisa e navega toda a TheMealDB; a curadoria só
  alimenta o filtro Speedy e a tab Rápidas.
- Receitas sem meta podem ser planeadas, com `porcoes = null`, sem escalar, e
  entram na lista de compras tal como escritas.
- A tab Rápidas e o chip Speedy coexistem: a tab é a vista dedicada com filtros
  extra; o chip serve para restringir a pesquisa geral.
- Perfil passa a ícone no cabeçalho do Início.
- Plano em semanas de segunda a domingo, com navegação entre semanas.
- Nome e passos das receitas da TheMealDB ficam em inglês no MVP.
- Com o chip Speedy ativo e a categoria "Todas", o feed do Início mostra todas
  as receitas Speedy curadas (o feed variado tem só 12 receitas e a interseção
  ficaria quase vazia). Numa categoria, ou na pesquisa, é a interseção.
- A pesquisa da tab Rápidas usa a mesma pesquisa em português sobre toda a API e
  fica só com as receitas da lista Rápidas, pela ordem da pesquisa. Filtros:
  "Até 10 min", "Até 15 min", dificuldade e as tags que a lista usa.
- Escolher uma receita no seletor do Meal Prep planeia-a logo com as
  porções-base; as porções mudam-se depois, tocando na ranhura.
- Antes de pesquisar, o seletor sugere os favoritos e as receitas curadas.
- "Adicionar ao plano" (Detalhe) oferece os próximos 14 dias e sugere a primeira
  refeição livre que ainda não passou.
- Uma receita aberta a partir do plano abre com as porções planeadas.
- A lista de compras cobre a semana inteira, incluindo os dias já passados. Se
  faltar rede para uma das receitas, mostra erro em vez de uma lista incompleta.
- Um item marcado continua marcado se o plano mudar e a quantidade aumentar (a
  marca é por semana e ingrediente, 5.1).
- O botão Surpreende-me também se esconde no seletor de receitas e na lista de
  compras.
- Em desenvolvimento, `EXPO_PUBLIC_MOSTRAR_RASCUNHOS=1` (em `.env.local`) mostra
  também as receitas com `revisto: false`, para testar os ecrãs antes da revisão.
  Não tem efeito em builds de produção (`__DEV__`).
- (Decisão do autor) Ingredientes e medidas aparecem em PT-PT; o nome do
  ingrediente vem de um dicionário curado que cobre toda a lista da TheMealDB.
- (Decisão do autor) Medidas sem conversão de unidades: escalam e somam só na
  unidade em que estão escritas.
- A pesquisa por ingrediente aceita o nome PT-PT, trocado pelo inglês antes de
  chamar a API.
- Permissão de notificações pedida na primeira abertura do Meal Prep.
- Janela de notificações de 7 dias.
- `porcoesBase` entra no ficheiro curado de receitas e a categoria de cada
  ingrediente entra no dicionário de ingredientes (necessários para escalar e
  agrupar).
- O ficheiro curado guarda também nome e imagem (snapshot da API), para a tab
  Rápidas carregar sem dezenas de chamadas.
- Claude escolhe os candidatos e faz o rascunho; o autor revê. Só conta como
  curado o que estiver `revisto: true`.
- O botão Surpreende-me mantém-se como hoje (toda a API).
- (Decisão do autor) Favoritos e configurações persistem entre aparelhos, em
  tabelas no Supabase.
- O plano e a lista de compras marcada também vão para a conta.
- As preferências são as notificações e o tema.
- Gravar exige rede; entre dois aparelhos vale a última gravação.
- Os favoritos que já estão no telemóvel passam para a primeira conta que
  iniciar sessão nele.
- Notificações canceladas ao terminar sessão.
- Alvo: Expo Go no iPhone; Android das notificações em melhor esforço.
- (Decisão do autor) A change `add-google-signin-biometric-lock` não é
  implementada neste MVP.
- (Decisão do autor) 2FA por código de email do Supabase, verificado na app,
  pedido em todo o login com password; limitação de segurança aceite (5.8).
- Sem "lembrar dispositivo"; a sessão restaurada não pede código.
- O 2FA e a mudança do email de confirmação de link para código aplicam-se
  também a contas existentes.
- Os templates de email ficam versionados no repositório e são colados à mão
  no painel do Supabase.
- Dias passados do plano só de leitura; substituir uma ranhura pede
  confirmação.
