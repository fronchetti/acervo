# Acervo da Família Fronchetti

Site de fotos da família, com senha, feito para o GitHub Pages.

**Senha:** `fronchetti`

> ⚠️ A senha só afasta visitantes casuais. **Não é segurança de verdade**: as fotos ficam num repositório público do GitHub, e quem achar o repositório ou o endereço direto de uma foto consegue vê-la.

## Como colocar fotos

1. Abra a pasta `photos/`. Ela já tem uma pasta para cada álbum:

   | Pasta | Álbum |
   |---|---|
   | `construindo-o-saber` | Construindo o Saber |
   | `felipe` | Felipe |
   | `em-familia` | Em Família |
   | `o-inicio` | O Início |
   | `viagem-a-mato-grosso` | Viagem a Mato Grosso |

2. Copie e cole as fotos na pasta do álbum (.jpg, .jpeg, .png, .webp ou .gif). Pode manter o nome que o celular deu.
3. Envie para o GitHub (**Add file → Upload files**, entrando antes na pasta do álbum).
4. Espere 1 ou 2 minutos e as fotos aparecem no site sozinhas.

- As fotos aparecem na ordem do nome do arquivo.
- O arquivo `LEIA-ME.txt` de cada pasta pode ficar lá: o site ignora ele.
- **Álbum novo:** crie uma pasta nova dentro de `photos/` (letras minúsculas, sem espaço nem acento, ex.: `natal-2005`) e coloque as fotos. O álbum aparece com o título "Natal 2005". Para mudar o título ou pôr uma descrição, edite `data/albums.json`.
- **Fotos leves:** fotos do celular têm 5 a 10 MB e deixam o site lento. Antes de enviar, diminua para uns 2000 px no lado maior (o site https://squoosh.app faz isso de graça).

## Legendas (opcional)

### Jeito fácil: página de edição

1. Abra `https://fronchetti.github.io/acervo/editar.html` (precisa da senha).
2. Escolha o álbum e escreva as legendas olhando cada foto. O que você digita fica guardado no navegador como rascunho.
3. Clique em **Baixar albums.json**.
4. Coloque o arquivo baixado na pasta `data` do site, substituindo o `albums.json` que já está lá, e envie para o GitHub.

A página sempre começa pelo `albums.json` publicado no site, com todas as fotos e as legendas já feitas. Depois de baixar, o rascunho é apagado.

### Jeito manual

Depois que as fotos aparecerem no site, abra `data/albums.json` no GitHub (ícone de lápis para editar). Cada foto está assim:

```json
{ "file": "IMG_2041.jpg" }
```

Para pôr legenda, acrescente os campos que quiser:

```json
{ "file": "IMG_2041.jpg", "description": "Todo mundo na praia de Caiobá.", "people": "Márcia, Felipe e Juliana", "date": "Janeiro de 1998", "place": "Caiobá" }
```

Dica: confira o arquivo em https://jsonlint.com antes de salvar. Uma vírgula faltando impede os álbuns de carregar.

Num álbum, você também pode escolher a capa com `"cover": "IMG_2041.jpg"`. Sem isso, a capa é a primeira foto.

## Documentos

Um álbum também pode ter documentos (certidões, fichas, listas de navio). Eles aparecem antes das fotos, na ordem do `data/albums.json`. Cada documento tem uma pasta em `documentos/<álbum>/<id>/` com as páginas em imagem e o PDF, e uma entrada em `documents` no álbum:

```json
{ "id": "1947-certidao-de-casamento", "title": "Casamento de Manoel e Maria da Glória", "description": "…", "people": "…", "date": "21 de junho de 1947", "place": "Penápolis, São Paulo", "pages": ["pagina-1.jpg"], "pdf": "1947-certidao-de-casamento.pdf" }
```

`source` (de onde veio o documento) é opcional. Os originais ficam em `arquivos-manoel/`, que não vai para o GitHub. Antes de publicar um documento, cubra RG, CPF e endereço de pessoas vivas.

## Como publicar no GitHub Pages (uma vez só)

1. Crie um repositório no GitHub (ex.: `acervo-fronchetti`). No plano grátis ele precisa ser **público**.
2. Envie todos os arquivos e pastas deste diretório, **incluindo a pasta `.github`**. Ela fica escondida em alguns computadores: no Mac, aperte Cmd + Shift + . no Finder para ver.
3. Vá em **Settings → Pages** e, em **Source**, escolha **GitHub Actions**.
4. Vá em **Actions → Publicar site → Run workflow** para a primeira publicação.
5. O site fica em `https://<seu-usuario>.github.io/acervo-fronchetti/`.

Daí em diante, todo envio de arquivos publica o site de novo sozinho.

## Árvore genealógica

A página da árvore (`arvore.html`) lê `data/familia.json`. Cada pessoa tem `name` e, se quiser, `born` (nascimento), `died` (falecimento), `bornDate` e `diedDate` (datas completas, mostradas ao tocar na pessoa), `diedPlace` (onde faleceu), `note` (lugar de nascimento ou origem), `about` (um pouco da história da pessoa, mostrado ao tocar nela), `spouse` (o par da pessoa, com os mesmos campos) e `children` (lista de filhos, cada um com os mesmos campos).

Os antepassados aparecem acima da árvore. Para isso, uma pessoa do casal principal tem `parents`, com `father` e `mother`; cada um deles pode ter os próprios `parents`, e assim por diante. `siblings` é um texto com os nomes dos irmãos. A página abre até os trisavós; os mais antigos aparecem no botão + de cada pessoa.

## Estrutura

```
index.html            ← tela da senha
albums.html           ← lista de álbuns
album.html            ← fotos de um álbum + visualizador
arvore.html           ← árvore genealógica
editar.html           ← página para escrever as legendas
css/style.css
js/                   ← scripts do site
data/albums.json      ← álbuns, fotos e legendas
data/familia.json     ← árvore genealógica
photos/<álbum>/       ← as fotos de cada álbum
documentos/<álbum>/   ← os documentos de cada álbum
scripts/atualizar_albuns.py      ← coloca as fotos novas no albums.json
.github/workflows/publicar-site.yml  ← publica o site a cada envio
robots.txt            ← mantém o site fora do Google
```

## Testar no computador (opcional)

Abrir o `index.html` com dois cliques não funciona. Na pasta do site, rode:

```
python3 scripts/atualizar_albuns.py
python3 -m http.server 8000
```

e abra http://localhost:8000.

## Trocar a senha

1. Gere o SHA-256 da senha nova, em minúsculas. No Mac ou Linux: `printf 'novasenha' | shasum -a 256`.
2. Troque o valor de `PASSWORD_HASH` em `js/auth.js`.
