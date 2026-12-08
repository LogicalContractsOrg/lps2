# Português Lógico — programas LPS em português

Programas LPS escritos em Português Lógico, o Logical English da língua
portuguesa. Cada programa começa com `a linguagem alvo é: lps.` e é a versão
portuguesa de um programa da pasta [`le/`](../le/), com os mesmos nomes
depois de `conhecido como`. O Português Lógico é uma língua piloto.

## Para começar
- [O incêndio](incendio.le): a mais pequena regra reativa. Se há um
  incêndio, o incêndio é combatido: é extinto, ou todos fogem. Quando o
  incêndio é extinto, deixa de haver incêndio.
- [A transferência](transferencia.le): duas contas, duas regras reativas e
  três restrições de integridade que dizem quem pode transferir.

## Experimentar
A interface do LPS2 está em inglês, por isso os nomes dos menus e dos
painéis aparecem em inglês.

1. Abra [o incêndio](incendio.le) e clique em **Run**. O painel
   **Timeline** mostra o incêndio nos momentos 0 e 1, e depois a ação
   `eliminate` e o evento `deal_with_fire` do momento 1 ao momento 2. A
   partir do momento 2 já não há incêndio.
2. Abra [a versão inglesa](../le/fire_simple.le) noutro separador e clique
   em **Run**. As duas execuções são iguais, porque o LPS2 lê os dois
   programas para as mesmas regras.
3. Abra [a transferência](transferencia.le) e clique em **Run**. A Fariba
   transfere 10 para o Bob, o Bob devolve-lhe 10, a Fariba transfere 20, e
   assim por diante. No momento 10 os dois têm 50.

## Mais
- [LPS programs in other languages](/docs/user/guide/languages): as
  palavras-chave de cada língua (em inglês).
- [Logical English for LPS](/docs/user/reference/le-for-lps): a referência
  (em inglês).
