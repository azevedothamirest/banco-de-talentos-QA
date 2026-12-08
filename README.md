# Banco de talentos de QA

Vitrine pública de profissionais de QA que estão em busca de vaga. Os perfis chegam por um formulário e aparecem aqui a partir de uma planilha publicada na web. A planilha é a única fonte de dados do site.

> Participação voluntária. Ninguém deve cobrar nada para entrar no banco de talentos.

## Sumário

- [Como funciona](#como-funciona)
- [Privacidade](#privacidade)
- [Recursos](#recursos)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Configuração](#configuração)
- [Atualizar os dados](#atualizar-os-dados)
- [Rodar localmente](#rodar-localmente)
- [Publicar no GitHub Pages](#publicar-no-github-pages)
- [Contato](#contato)

## Como funciona

1. As pessoas preenchem um **Google Forms**. As respostas caem numa **planilha do Google Sheets**.
2. A aba **`vitrine`** da planilha monta os dados já anonimizados: nome e LinkedIn só aparecem para quem autorizou; os demais aparecem como *Anônimo*.
3. A aba é **publicada na web** em formato CSV.
4. O site lê esse CSV no navegador (`assets/js/app.js`) e monta os cards com os filtros.

Não há backend, banco de dados nem build. É HTML, CSS e JavaScript puros.

## Privacidade

- O site lê **somente a aba `vitrine`**, nunca a aba de respostas.
- A anonimização acontece na planilha, antes da publicação. Mudar o site não expõe dados que a vitrine já esconde.
- O link usado no site é o **CSV publicado**. Nunca coloque no repositório o link de edição da planilha.
- Remoção de perfil: a pessoa pede pelo e-mail de contato, e o registro é apagado da planilha.

## Recursos

- **Cards** com senioridade, experiência, tipos de teste, ferramentas, idiomas, modalidade, regime e disponibilidade.
- **Filtros combinados**:
  - Senioridade e modalidade: escolha única.
  - Regime, ferramentas e idiomas: seleção múltipla. A pessoa aparece se tiver **qualquer** item marcado.
  - Busca livre por nome, tipo de teste ou ferramenta.
- **Ferramentas normalizadas**: "Cypress", "cypress" e "CYPRESS" são a mesma ferramenta. Acentos, espaços e pontuação também são ignorados.
- **Regime inclusivo**: quem aceita "ambos", "todos" ou "qualquer" aparece em CLT e em PJ.
- **Contador fixo** com o total de perfis da lista.
- **Tela de carregamento** com tempo mínimo configurável.
- **Modo demonstração**: se a planilha não carregar, o site mostra exemplos com um aviso.

## Estrutura do projeto

```
.
├── index.html               # Estrutura da página
├── assets/
│   ├── css/
│   │   └── styles.css       # Visual (tema escuro, degradê roxo e verde)
│   └── js/
│       └── app.js           # Leitura do CSV, filtros e cards
└── README.md
```

## Configuração

Tudo que pode ser ajustado fica no topo de `assets/js/app.js`, no objeto `CONFIG`:

| Chave | O que faz |
| --- | --- |
| `sheetCsvUrl` | Link CSV da aba `vitrine` publicada. |
| `minLoaderMs` | Tempo mínimo da tela de carregamento, em milissegundos. |

As cores ficam em variáveis CSS no início de `assets/css/styles.css`:

```css
:root {
  --violet: #a78bfa;
  --green: #4ade80;
  /* ... */
}
```

## Atualizar os dados

Os dados se atualizam sozinhos. Não é preciso mexer no código.

1. Confira que a aba `vitrine` está publicada em **Arquivo > Compartilhar > Publicar na web**.
2. Deixe marcado **Republicar automaticamente quando houver alterações**.
3. Recarregue o site. O Google pode levar alguns minutos para refletir mudanças.

Se a vitrine ficar vazia, confira as fórmulas da linha 4 da aba `vitrine` (colunas A, B e C) e se elas apontam para a linha 2 da aba de respostas.

Se você trocar a planilha por outra, atualize `sheetCsvUrl` em `assets/js/app.js`.

## Rodar localmente

O site usa módulos JavaScript, então precisa de um servidor local. Abrir o arquivo direto no navegador não funciona.

```bash
# Python 3
python -m http.server 8000

# ou Node.js
npx serve .
```

Depois abra `http://localhost:8000`.

## Publicar no GitHub Pages

1. Em **Settings > Pages**, escolha **Deploy from a branch**.
2. Selecione a branch `main` e a pasta `/ (root)`.
3. Salve. O site fica disponível em `https://azevedothamirest.github.io/banco-de-talentos-qa/`.

Para usar um domínio próprio, adicione-o em **Settings > Pages > Custom domain** e configure o DNS no registrador.

## Contato

Para atualizar ou remover um perfil: [azevedothamirest@gmail.com](mailto:azevedothamirest@gmail.com)
