# Italiano Logico — programmi LPS in italiano

Programmi LPS scritti in Italiano Logico, il Logical English della lingua
italiana. Ogni programma comincia con `il linguaggio obiettivo è: lps.` ed è
la versione italiana di un programma della cartella [`le/`](../le/), con gli
stessi nomi dopo `noto come`. L'Italiano Logico è una lingua in bozza.

## Per cominciare
- [L'incendio](incendio.le): la più piccola regola reattiva. Se c'è un
  incendio, l'incendio è affrontato: si spegne, oppure tutti fuggono. Quando
  l'incendio è spento, non c'è più l'incendio.
- [Il bonifico](bonifico.le): due conti, due regole reattive e tre vincoli
  di integrità che dicono chi può trasferire denaro.

## Provare
L'interfaccia di LPS2 è in inglese, quindi i nomi dei menu e dei pannelli
compaiono in inglese.

1. Apri [l'incendio](incendio.le) e fai clic su **Run**. Il pannello
   **Timeline** mostra l'incendio nei momenti 0 e 1, poi l'azione
   `eliminate` e l'evento `deal_with_fire` dal momento 1 al momento 2. Dal
   momento 2 l'incendio non c'è più.
2. Apri [la versione inglese](../le/fire_simple.le) in un'altra scheda e fai
   clic su **Run**. Le due esecuzioni sono uguali, perché LPS2 legge i due
   programmi come le stesse regole.
3. Apri [il bonifico](bonifico.le) e fai clic su **Run**. Fariba trasferisce
   10 a Bob, Bob le restituisce 10, Fariba trasferisce 20, e così via. Al
   momento 10 hanno 50 ciascuno.

## Per saperne di più
- [LPS programs in other languages](/docs/user/guide/languages): le parole
  chiave di ogni lingua (in inglese).
- [Logical English for LPS](/docs/user/reference/le-for-lps): il
  riferimento (in inglese).
