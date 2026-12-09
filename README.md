<div align="center">

<img src="assets/img/og.png" alt="Banco de talentos de QA" width="100%">

# Banco de talentos de QA

**Uma vitrine gratuita de profissionais de QA em busca de oportunidade,<br>feita pela comunidade, para a comunidade.**

[![Ver o banco de talentos](https://img.shields.io/badge/Ver%20o%20banco%20de%20talentos-A78BFA?style=for-the-badge&logo=githubpages&logoColor=white&labelColor=1C1C1C)](https://azevedothamirest.github.io/banco-de-talentos-QA/)
[![Quero participar](https://img.shields.io/badge/Quero%20participar-3DF5A7?style=for-the-badge&logo=googleforms&logoColor=1C1C1C&labelColor=1C1C1C)](https://docs.google.com/forms/d/e/1FAIpQLSdra2ouS61MWCwPGPlibB6p8Cu6A2oYqb0AqBJuRSpGdxfEKQ/viewform)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-yellow?style=for-the-badge&labelColor=1C1C1C)](LICENSE)

[Para quem busca vaga](#-para-quem-busca-vaga) ·
[Para quem recruta](#-para-quem-recruta) ·
[Privacidade](#-privacidade) ·
[Como funciona](#%EF%B8%8F-como-funciona)

</div>

---

## 🙋 Para quem busca vaga

1. Preencha o [formulário](https://docs.google.com/forms/d/e/1FAIpQLSdra2ouS61MWCwPGPlibB6p8Cu6A2oYqb0AqBJuRSpGdxfEKQ/viewform) — leva cerca de **3 minutos**.
2. Escolha se o seu **nome e LinkedIn** podem aparecer. Se não, o perfil fica **anônimo**.
3. Pronto: seu perfil entra na vitrine assim que a planilha é atualizada.

> [!NOTE]
> A participação é **voluntária e gratuita**. Ninguém deve cobrar nada para incluir você neste banco de talentos.

## 🔎 Para quem recruta

Acesse a [vitrine](https://azevedothamirest.github.io/banco-de-talentos-QA/) e filtre os perfis. Quando a pessoa autorizou, o LinkedIn dela aparece no card para contato direto.

## 🔒 Privacidade

| | |
|---|---|
| 👤 **Anônimo por padrão** | Nome e LinkedIn só aparecem com autorização no formulário |
| 💸 **Sem fins lucrativos** | O projeto não arrecada dinheiro de quem participa nem de quem recruta |
| ✏️ **Você no controle** | Para atualizar ou remover seu perfil, escreva para [azevedothamirest@gmail.com](mailto:azevedothamirest@gmail.com) |

## ⚙️ Como funciona

```mermaid
flowchart LR
    A["📝 Formulário<br/>Google Forms"] --> B["📊 Planilha publicada<br/>(CSV)"]
    B --> C["🌐 Página estática<br/>GitHub Pages"]
    C --> D["👀 Recrutadores"]
```

Página estática em **HTML, CSS e JavaScript puro**, sem build e sem backend: os perfis são lidos da planilha a cada visita.

```text
banco-de-talentos-QA/
├── index.html
└── assets/
    ├── css/styles.css
    ├── js/app.js        ← leitura da planilha, filtros e cards
    └── img/             ← imagem de compartilhamento
```

Para ver localmente, sirva a pasta com qualquer servidor estático:

```bash
npx serve .
```

## 💜 Feito por

[Thamires Azevedo](https://azevedothamirest.github.io) · [@qa.thami](https://www.instagram.com/qa.thami/) · [LinkedIn](https://www.linkedin.com/in/qathamiresazevedo)

## 📄 Licença

[MIT](LICENSE): use, copie e adapte à vontade.

<div align="center"><sub>Se este projeto ajudou você a encontrar (ou contratar) alguém, conta pra mim! 🍀</sub></div>
