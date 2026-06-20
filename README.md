# Desktop Pet

Um bichinho virtual de desktop, no estilo Tamagotchi, feito para morar em uma janelinha transparente e sempre visível enquanto você trabalha. O protótipo roda com **Tauri 2**, **React** e **TypeScript**, com estado persistido localmente e regras baseadas em tempo real.

O objetivo é simples: cuidar do pet ao longo do dia. Ele sente fome, fica cansado, se suja, perde felicidade, trabalha para ganhar moedas, dorme para recuperar energia e pode até morrer se for negligenciado por muito tempo.

## Visão Geral

O app abre como uma janela pequena, sem borda do sistema, posicionada no desktop. O pet é desenhado em SVG pela própria interface, então não depende de sprites externos neste momento. A janela pode ser arrastada pelo card, minimizada para a bandeja e reaberta pelo menu do tray.

O protótipo já tem:

- Pet com nome e cores personalizáveis.
- Quatro atributos principais: fome, energia, higiene e felicidade.
- Decaimento em tempo real, inclusive enquanto o app está fechado.
- Ações de cuidado: alimentar, brincar, limpar e dormir.
- Trabalho para ganhar moedas.
- Carteira com saldo de moedas.
- Loja inicial com compra de recuperação de sono.
- Humor visual conforme o estado do pet.
- Notificações nativas quando algum atributo fica crítico.
- Morte por negligência prolongada e opção de recomeçar.
- Salvamento automático no `localStorage`.
- Ícone na bandeja do sistema com opções para mostrar, esconder e sair.

## Como o Jogo Funciona

Cada pet tem um estado salvo com nome, aparência, atributos, moedas, data de nascimento e último momento processado. A engine compara o horário atual com `lastUpdate` e aplica a passagem de tempo proporcionalmente.

Os atributos variam de `0` a `100`:

| Atributo | O que representa |
| --- | --- |
| Fome | Quanto o pet está alimentado. Quanto menor, mais fome ele sente. |
| Energia | Quanto fôlego ele ainda tem para ficar acordado, brincar ou trabalhar. |
| Higiene | Quanto ele está limpo. |
| Felicidade | Quanto ele está satisfeito e animado. |

Quando alguma barra fica abaixo do limite crítico, o pet começa a acumular horas de negligência. Se esse tempo acumulado chegar ao limite configurado, ele morre e o jogo mostra a opção de começar de novo.

## Ações

| Ação | Efeito no protótipo |
| --- | --- |
| Alimentar | Aumenta a saciedade, com pequeno custo de energia. |
| Brincar | Aumenta a felicidade, mas gasta energia, higiene e um pouco de saciedade. |
| Limpar | Recupera a higiene. |
| Trabalhar | Ativa ou desativa o ganho de moedas por tempo real. |
| Dormir | Recupera energia com o tempo e reduz o decaimento dos outros atributos. |
| Comprar sono | Gasta moeda na loja para recuperar energia rapidamente. |

Enquanto dorme, o pet não trabalha. Quando a energia chega perto do máximo, ele acorda sozinho.

## Interface

Alguns controles importantes:

- Clique no pet para abrir ou esconder os botões de ação.
- Clique direito no card para mostrar ou esconder as barras de atributos.
- Use o botão de loja para comprar recuperação de sono.
- Use o botão de carteira para ver as moedas.
- Use o baú/configurações para criar um novo pet, trocar nome e cores, minimizar ou fechar.
- Fechar pela janela encerra o app; minimizar apenas esconde a janela e mantém o pet rodando na bandeja.

## Balanceamento Atual

Os números principais ficam em `src/game/engine.ts`.

| Regra | Valor atual |
| --- | --- |
| Moedas iniciais | `10` |
| Ganho trabalhando | `12` moedas por hora |
| Recuperação dormindo | `30` de energia por hora |
| Limite crítico | `12` |
| Morte por negligência | `18` horas acumuladas |

O decaimento também é calculado por hora real:

| Atributo | Perda por hora |
| --- | --- |
| Fome/saciedade | `9` |
| Energia | `5` |
| Higiene | `4` |
| Felicidade | `6` |

## Tecnologias

- **Tauri 2**: empacotamento desktop, janela transparente, tray icon e comandos nativos.
- **React 18**: interface do pet e dos painéis.
- **TypeScript**: tipos do estado, engine e componentes.
- **Vite**: servidor de desenvolvimento e build do frontend.

## Pré-requisitos

Você precisa ter instalado:

1. **Node.js 18+** e **npm**.
2. **Rust**, de preferência via [rustup](https://rustup.rs).
3. Dependências de sistema do Tauri para sua plataforma.

A documentação oficial do Tauri mantém a lista atualizada: <https://v2.tauri.app/start/prerequisites/>

## Rodando em Desenvolvimento

Instale as dependências:

```bash
npm install
```

Abra o app desktop em modo desenvolvimento:

```bash
npm run tauri dev
```

Para rodar só o frontend no navegador:

```bash
npm run dev
```

Alguns comandos nativos do Tauri, como minimizar, arrastar janela e fechar o app real, só funcionam dentro do runtime desktop.

## Build

Gere a versão de produção:

```bash
npm run tauri build
```

Os instaladores ficam em:

```text
src-tauri/target/release/bundle/
```

Dependendo do sistema operacional, o Tauri gera formatos como `.msi`, `.exe`, `.dmg`, `.app`, `.deb` ou `.AppImage`.

## Estrutura do Projeto

```text
src/
  App.tsx                 Interface principal, loop do jogo e ações da UI
  App.css                 Estilos da janela e dos painéis
  main.tsx                Entrada do React

  components/
    Pet.tsx               Desenho SVG do pet e variações de humor
    Pet.css               Animações e estilos do pet
    StatBar.tsx           Barra visual de atributo

  game/
    engine.ts             Regras de tempo, ações, trabalho, sono, loja e humor
    notifications.ts      Notificações quando atributos ficam críticos
    storage.ts            Salvamento e carregamento via localStorage
    types.ts              Tipos centrais do estado do jogo

src-tauri/
  src/main.rs             Janela, tray icon e comandos nativos
  tauri.conf.json         Configuração do app desktop
  capabilities/           Permissões Tauri
  icons/                  Ícones do aplicativo
```

## Status do Protótipo

Este projeto ainda é um protótipo jogável. A base principal já existe: loop de tempo, persistência, estado emocional, ações, economia simples e UI desktop. O próximo passo natural é transformar a loja e o sistema de moedas em uma camada maior de progressão, com itens, upgrades, skins e eventos.

## Contribuindo

Contribuições são bem-vindas. Se quiser evoluir o Desktop Pet, abra uma issue com a ideia ou envie um pull request com a mudança.

Antes de enviar um PR:

- rode o projeto localmente;
- mantenha a mudança focada em um problema ou melhoria;
- descreva o que foi alterado e como testar;
- evite misturar refatorações grandes com mudanças de comportamento.

## Licença

Este projeto é distribuído sob a licença MIT. Isso permite usar, copiar, modificar e distribuir o código, inclusive em forks e contribuições, desde que os avisos de licença sejam preservados.

Se você contribuir com código, documentação ou assets por pull request, sua contribuição será considerada licenciada sob a mesma licença MIT do projeto.
