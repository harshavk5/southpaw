// Checks that every Slippery puzzle can be solved in the number of moves the game shows.
const {makeLevel, solve} = require('../public/games.js');
for (let level = 1; level <= 300; level++) {
  const L = makeLevel(level), fewest = L && solve(L.rocks, L.n, L.start).get(L.goal[1] * L.n + L.goal[0]);
  if (!L || fewest !== L.par) throw new Error(`Level ${level} is wrong`);
}
console.log('300 levels are solvable');
