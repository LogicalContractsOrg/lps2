# Français Logique — programmes LPS en français

Des programmes LPS écrits en Français Logique, le Logical English de la
langue française. Chaque programme commence par `la langue cible est: lps.`
et il est la version française d'un programme du dossier [`le/`](../le/),
avec les mêmes noms après `connu comme`. Le Français Logique est une langue
pilote.

## Pour commencer
- [L'incendie](incendie.le) : la plus petite règle réactive. S'il y a un
  incendie, l'incendie est maîtrisé : on l'éteint, ou tout le monde fuit.
  Quand l'incendie est éteint, il n'y a plus d'incendie.
- [Le virement](virement.le) : deux comptes, deux règles réactives et trois
  contraintes d'intégrité qui disent qui peut virer de l'argent.

## Essayer
L'interface de LPS2 est en anglais : les noms des menus et des panneaux
apparaissent donc en anglais.

1. Ouvrez [l'incendie](incendie.le) et cliquez sur **Run**. Le panneau
   **Timeline** montre l'incendie aux instants 0 et 1, puis l'action
   `eliminate` et l'événement `deal_with_fire` de l'instant 1 à l'instant 2.
   À partir de l'instant 2, il n'y a plus d'incendie.
2. Ouvrez [la version anglaise](../le/fire_simple.le) dans un autre onglet
   et cliquez sur **Run**. Les deux exécutions sont identiques, car LPS2 lit
   les deux programmes comme les mêmes règles.
3. Ouvrez [le virement](virement.le) et cliquez sur **Run**. Fariba vire 10
   à Bob, Bob lui rend 10, Fariba vire 20, et ainsi de suite. À l'instant 10,
   chacun a 50.

## Pour aller plus loin
- [LPS programs in other languages](/docs/user/guide/languages) : les mots
  clés de chaque langue (en anglais).
- [Logical English for LPS](/docs/user/reference/le-for-lps) : la référence
  (en anglais).
