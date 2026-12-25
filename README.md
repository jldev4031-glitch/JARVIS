# JARVIS

Assistente pessoal local para Windows, com interface web em português, comandos para abrir aplicativos, cálculos, pesquisa e entrada e saída por voz.

## Requisitos

- Windows e Node.js 18 ou superior.
- Navegador moderno. O reconhecimento de voz depende do suporte do navegador e da permissão de microfone.
- Internet para consultas à Wikipédia, pesquisas e serviços de voz que a utilizem.

## Como executar

Abra `Iniciar JARVIS.cmd` com dois cliques ou execute `node server.js` na pasta do projeto. A interface abre no navegador padrão. Mantenha a janela do servidor aberta e pressione Ctrl+C para encerrar.

Digite `ajuda` para ver exemplos. Você também pode dizer “Abra a calculadora”, “Que horas são?” ou “Quanto é 25 vezes 4?”. Clique no microfone para falar.

## Relatório do projeto

### Funcionamento

O servidor HTTP usa os módulos nativos do Node.js e escuta em uma porta dinâmica de `127.0.0.1`. A interface envia comandos ao servidor local. O classificador reconhece comandos predefinidos e operações aritméticas. Perguntas gerais consultam a Wikipédia em português. Pesquisas explícitas abrem o Google no navegador.

### Recursos

- Abertura de aplicativos Windows, como calculadora, bloco de notas e explorador.
- Consulta de data e hora e cálculos básicos.
- Conversa por texto, reconhecimento de voz quando disponível e respostas faladas opcionais.
- Interface responsiva com atalhos e visualização animada.

### Segurança e privacidade

O servidor verifica o endereço de acesso e usa um token aleatório para comandos. A abertura de programas usa uma lista predefinida. O microfone só é ativado ao clicar. O navegador pode enviar áudio ao seu serviço de reconhecimento. Perguntas são enviadas à Wikipédia e pesquisas ao Google. A conversa não é persistida pelo JARVIS.

### Limitações

Esta versão usa regras e consultas à Wikipédia. Não inclui um modelo de IA conversacional. O reconhecimento de voz depende do navegador e pode exigir internet. Os comandos de aplicativos são específicos do Windows.

### Estrutura

```text
server.js          Servidor e processamento de comandos
public/index.html  Interface
public/style.css   Estilos
public/app.js      Interações e voz
Iniciar JARVIS.cmd Inicialização no Windows
LEIA-ME.txt        Guia de uso original
```

### Verificação

A sintaxe de `server.js` e `public/app.js` foi verificada com Node.js. A classificação de exemplos de ajuda, horário, cálculo e abertura de aplicativo foi verificada sem iniciar programas externos.
