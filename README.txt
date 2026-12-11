EOS_L2_CO Assessment Package - Build the game design

Open index.html in a modern browser to run the offline assessment.
This folder is self-contained and does not use any file from the original package.

js/questions.js  Questions, answers and hints
js/app.js        Screens, scoring and controls (scenario, part and skill badge names are at the top)
js/game.js       The brick breaker (colours and game length are at the top)
js/arrange.js    Drag and drop for the arrange questions
css/main.css     All styling (colours are at the top)

Points, badge limits and answer order are the same as in the original package,
except that question 8 no longer starts with its steps already in the correct order.
The whole assessment takes up to 20 minutes. Answers are submitted automatically after 19 minutes,
which leaves a minute for the results and one 30-second game. These limits are at the top of js/app.js
and js/game.js.

The game, skill badges and coder rank do not affect the score.
