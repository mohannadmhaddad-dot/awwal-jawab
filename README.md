# أول جواب

لعبة أسئلة لفريقين. شاشة للاعبين، وتلفون للمقدّم يدخل برمز QR بدون حساب.

- تشغيل: `npm install` ثم `npm start` (المنفذ من `PORT` أو 3000)
- الأسئلة: `questions.txt`. كل سطر: `السؤال|جواب~تلميح|… (10 أجوبة من السهل للصعب)!فخ|فخ|فخ` (خصم الفخاخ بالترتيب: 30، 60، 90)
- القوانين: `game.js`، والاتصال: `server.js`، والشاشات: `public/`
- الغرف محفوظة بالذاكرة، فإعادة تشغيل السيرفر تنهي الألعاب الجارية. لازم نسخة واحدة من السيرفر.

## Picture and clue questions

A line starting with `@img ` or `@clue ` is a card question: `question|key=answer~hint|…(10)!key=trap|key=trap|key=trap`.
For `@img` the key is a file name in `pics/` without its extension (svg, png, jpg, webp). For `@clue` it is the text shown on the card.
Traps are correct answers that are not among the ten. Flags come from flag-icons (MIT, see `pics-LICENSE.txt`).

## Offers and changing the question

`bonus.txt` holds the bonus questions (`#متوسط` and `#صعب`, each line `question|answer`). A team that gives three correct answers in a row sometimes (about one time in three, `OFFER_CHANCE`) gets to pick one of three offers.
Each team can change the question once per game, before the first correct answer. Animal photos: see `pics-CREDITS.txt`.

`@find ` before a normal question line makes a word search: the ten answers and the three traps are hidden in a fresh letter board each time. Single words of 3 to 9 letters; none may contain another.
