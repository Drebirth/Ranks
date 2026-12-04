---
name: "Ranks Editorial Dark"
description: "Sistema de design editorial e comunitário em modo escuro para a plataforma Ranks, combinando superfícies em ardósia profunda com tipografia editorial de alto contraste e destaques em coral e ouro de pódio."
---

## Overview

**Ranks** é uma plataforma comunitária de rankings colaborativos em Português (BR), inspirada no rigor editorial do Letterboxd e na energia social e de descoberta do Product Hunt. A interface prioriza leitura escaneável de capas, hierarquia numérica forte para posições de pódio (`#1`, `#2`, `#3`) e micro-estatísticas claras (participantes, votos, curtidas).

O estilo visual adota um **modo escuro editorial de alto contraste** com superfícies em ardósia fria (`#0E141A` a `#2F353D`), evitando preto puro para prevenir halação de texto, e reservando cores vibrantes apenas para ações principais, estados de seleção e medalhas de pódio.

## Colors

A paleta combina neutros frios em ardósia para profundidade de camadas, coral vibrante (`#FF6154`) para chamadas à ação e identidade da marca, esmeralda (`#4EDEA3`) para confirmações e crescimento, além de tons metálicos dedicados para o pódio (`#1` Ouro, `#2` Prata, `#3` Bronze).

- **Primary:** Coral editorial para botões principais, estados ativos e destaques de marca.
- **Tertiary:** Esmeralda para indicadores de consenso, validações e ações positivas.
- **Podium (Gold / Silver / Bronze):** Reservados exclusivamente para posições `#1`, `#2` e `#3` no pódio e medalhas de ranking.

```yaml
colors:
  gold: "#F59E0B"
  on-gold: "#161C23"
  silver: "#CBD5E1"
  on-silver: "#161C23"
  bronze: "#E08E45"
  on-bronze: "#161C23"
  warning: "#F59E0B"
  on-warning: "#161C23"
  warning-container: "#3B2606"
  on-warning-container: "#FDE68A"
  success: "#4EDEA3"
  on-success: "#003824"
  dark:
    primary: "#FFB4AB"
    on-primary: "#690004"
    primary-container: "#FF6154"
    on-primary-container: "#410002"
    secondary: "#FFB4AB"
    on-secondary: "#5B1A15"
    secondary-container: "#7B322B"
    on-secondary-container: "#FFDAD5"
    tertiary: "#4EDEA3"
    on-tertiary: "#003824"
    tertiary-container: "#00AB76"
    on-tertiary-container: "#002113"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0E141A"
    on-background: "#DDE3EC"
    surface: "#0E141A"
    surface-dim: "#090F15"
    surface-bright: "#343A41"
    surface-container-lowest: "#090F15"
    surface-container-low: "#161C23"
    surface-container: "#1A2027"
    surface-container-high: "#242A32"
    surface-container-highest: "#2F353D"
    on-surface: "#DDE3EC"
    surface-variant: "#2F353D"
    on-surface-variant: "#A6ACB5"
    outline: "#787E85"
    outline-variant: "#2F353D"
    inverse-surface: "#DDE3EC"
    inverse-on-surface: "#161C23"
    inverse-primary: "#B22A24"
```

## Typography

A tipografia pareia **Crimson Pro** para títulos editoriais e números de pódio (`#1`, `#2`, `#3`) com **Commissioner** para interface, navegação e metadados de alta legibilidade em Português (BR). **Source Code Pro** é utilizada para pontuações, posições numéricas tabulares e contadores.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Commissioner"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Commissioner"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Commissioner"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Commissioner"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Commissioner"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "Source Code Pro"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.2px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

O layout utiliza um **Grid Fixo de Largura Máxima** (`1280px`) centralizado para desktop, com colapso fluido para 1 ou 2 colunas em tablet e mobile. Toda a escala segue múltiplos de `4px` e `8px` para alinhamento rigoroso entre cards de ranking, listas e barras de ação.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

A hierarquia visual é construída por **camadas tonais** (`surface` → `surface-container-low` → `surface-container` → `surface-container-high`) combinadas com **bordas sutis de baixo contraste** (`outline-variant`). Não há sombras pesadas nem efeitos de vidro fosco (`backdrop-blur`), preservando nitidez editorial sobre fundos escuros.

## Shapes

Cantos arredondados moderados equilibram precisão técnica com acolhimento social: `8px` para botões e inputs, `12px` para cards e capas de itens, `16px` para containers e pódios, e pílulas completas (`9999px`) para chips de categoria e badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

As transições são rápidas e precisas. Feedback de hover e seleção ocorre em `120ms` usando apenas `opacity`, `transform` e cor. Arrastar itens no construtor de ranking usa elevação tonal imediata sem animações decorativas em loop.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tom de voz:** Editorial, direto e comunitário em Português (BR) — sem jargões corporativos ou anglicismos desnecessários (usar *Rank*, *Ranking*, *Curtidas*, *Participantes*, *Pool*).
- **Capitalização:** Title Case em títulos de Ranks e ações principais (`Montar Meu Ranking`, `Criar Rank`); Sentence case em descrições e avisos.
- **Números:** Contadores e pontuações usam sempre `tabular-nums` (`1.420 votos`, `94,8 pts`, `#1`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
