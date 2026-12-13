# AR Battle Mobile

## Compatibilidade (Galaxy A10)
O A10 não tem giroscópio, e não conte com ARCore nele. Por isso o jogo usa câmera + HTML5 no Chrome (sem sensores),
e identifica os participantes por um colete de duas cores. Servidor Node.js + WebSocket.

## Rodar no computador
1. Instale o Node.js 18 ou mais novo.
2. Nesta pasta: `npm install` e `npm start`.
3. Abra http://localhost:3000

## Jogar nos celulares (precisa de HTTPS para a câmera)
Opção A: envie a pasta para o GitHub e crie um "Web Service" no Render (ou similar):
build `npm install`, start `npm start`.
Opção B (teste): com o servidor ligado, rode `cloudflared tunnel --url http://localhost:3000`
e abra o link https nos celulares.

## Instalar no Android
Abra o link no Chrome > menu ⋮ > "Adicionar à tela inicial" (ou "Instalar app").

## Preparar os jogadores
Cada um prende no peito duas folhas: em cima a cor mostrada na sala, embaixo AMARELO.
Use papel fosco e de cor viva, em lugar bem iluminado.

## Teste
1. Um cria a sala, os outros entram com o código (2 a 4 jogadores).
2. Teste o acerto a 1, 3 e 5 metros. 5 acertos eliminam.
3. Se falhar: melhore a luz, use folhas maiores ou a opção "Celular bom".

## Limitações
- A detecção por cor pode errar com pouca luz ou com objetos das mesmas cores no ambiente.
  Ela reconhece o colete, não a pessoa.
- O celular informa o acerto; um usuário técnico poderia trapacear. Jogue com amigos.
- As salas ficam na memória: reiniciar o servidor apaga. Sem reconexão automática.
- Nenhuma imagem da câmera é enviada ou gravada.
- É um app web instalável, não um APK.
