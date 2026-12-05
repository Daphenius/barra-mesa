# Barra da Mesa

## Sobre como este módulo foi feito

> Sei que parte da comunidade não gosta de módulos produzidos com IA, então prefiro ser transparente: este foi desenvolvido com ajuda de IA. Não sou programador.
>
> Tudo começou quando um amigo me disse: “cara, ficou muito mais simples, é só fazer uma macro do que você quer”. Fiz a macro para a minha mesa, fui adaptando conforme a necessidade dos jogos e, no fim, ela virou um módulo. Uso nas minhas próprias sessões e resolvi compartilhar caso seja útil para mais alguém.
>
> Se encontrar bugs ou tiver sugestões, abra uma issue. Todo retorno é bem-vindo.

Organize a barra de controles da cena (a coluna de botões à esquerda) do seu jeito. Cada módulo costuma colocar o botão dele no fim do grupo de Tokens, e com vários módulos a barra vira uma fila sem ordem. Com a Barra da Mesa você arrasta cada botão para o grupo e a posição que fazem sentido, cria grupos seus e esconde o que não usa.

Testado no Foundry VTT e no sistema D&D 5e. Não depende de sistema.

## Instalação

No Foundry, em **Módulos complementares → Instalar módulo**, cole o link do manifesto:

```
https://github.com/Daphenius/barra-mesa/releases/latest/download/module.json
```

Requer Foundry VTT v14.

## Como usar

![Organizar a barra](docs/janela-mesa.png)

Abra **Configurações → Configurar módulos → Barra da Mesa → Organizar botões** (só o Mestre).

- **Grupos (esquerda):** arraste para mudar a ordem dos grupos na barra. Clique num grupo para ver os botões dele.
- **Botões (centro):** arraste para mudar a ordem. Para levar um botão a outro grupo, solte-o em cima do grupo, na coluna da esquerda. O olho esconde o botão da barra.
- **Novo grupo:** cria um grupo seu, com nome e ícone. Junte nele os botões dos seus módulos. Apagar o grupo devolve os botões para onde vieram.
- **Como fica (direita):** a barra como vai ficar, antes de salvar.
- **Salvar:** a barra muda na hora para todos no mundo. **Restaurar padrão** volta ao que o Foundry e os módulos montam (vale depois de salvar).

![Botão levado para Paredes](docs/janela-paredes.png)

### O que pode mudar de grupo

- **Botões** (abrem uma janela ou fazem algo no clique, como os botões da maioria dos módulos): mudam de grupo, de posição e podem ser escondidos.
- **Liga/desliga** (como Movimento livre): mudam de posição e podem ser escondidos, mas ficam no grupo deles.
- **Ferramentas** (Selecionar, Paredes, Luz...): trabalham com a camada do grupo, então só mudam de posição. Aparecem com um cadeado.

Os jogadores veem a mesma organização, só com os botões que eles já tinham. Um grupo novo em que o jogador não tem nenhum botão não aparece para ele. Um grupo novo sempre começa com **Selecionar**: o Foundry precisa de uma ferramenta comum em cada grupo.

Se um módulo for instalado depois, o botão dele aparece no fim do grupo onde o módulo o colocou; abra a janela de novo para arrumá-lo. Se um módulo for desligado, o botão dele simplesmente some da barra, sem erro.

## Como funciona

Tudo pelo caminho nativo do Foundry: o Foundry monta a barra e chama o gancho `getSceneControlButtons`, em que cada módulo põe os seus botões. A Barra da Mesa entra por último nesse mesmo gancho e só muda a ordem, o grupo e a visibilidade dos botões. Nada mexe no HTML da barra. A organização fica numa configuração do mundo.

Para macros: `game.modules.get("barra-mesa").api.abrir()` abre a janela.
